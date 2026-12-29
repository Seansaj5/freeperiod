"""The Mango RS's cabin behind the dashboard, after the last series of the early-nineties rally hatchback in yellow (car-notes/mango-real.md): everything black,
suede with slanting double seams of yellow thread. High-backed seats with a slot in the head, the same cloth on the bench, black doors whose armrest climbs into the
handle, a plain plastic console with a leather boot and an egg-shaped knob, drilled aluminium pedals. Tools: art/kit/trim.py.
"""
from carkit import *
import carspec as S
from kit import dash as K
from kit import trim as T
from kit.trim import best, inset, rounded, wide, lerp, arc

YELLOW, RED = 0xd8b545, 0xc4161f
SUEDE, CLOTH, SHELL, SHELL2, PAD, BLACK = 0x434344, 0x4b4b4c, 0x454340, 0x343230, 0x444445, 0x18181a   # suede, pricked cloth, plastics, padded vinyl
LOOK = T.Look(hide=SUEDE, hide2=SUEDE, insert=CLOTH, insert_slot='soft', thread=YELLOW, thread2=0x2a2a2c, cord=0x222223, dark=BLACK, plastic=SHELL, carpet=0x343434, mat=0x3e3e3f, lining=0x4c4e55,
              accent=('trim', SHELL2), bright=('trim', 0x26262a), glow=0xffb347, name='MANGO', badge='', pattern=('perf', .0085))
PLAIN = LOOK.but(thread=0x1c1c1e)                        # where the real car has black thread

DECK = .533                                              # height of the console beside the stick
LEVER = dict(at=(.004, DECK + .037, .150), len=.112)     # pivot of lever() in the car, and from there to the middle of the knob
DOOR_Z = -.604                                           # rear edge of the doors, as cut in body.py
E_ = S.EYE[2]
REAR_Z = E_ - .92                                        # crease of the bench
GLASS = (.945, -1.835)                                   # foot of the window in the tailgate (y, z)


def cabin():
    """Everything but the dashboard, the steering wheel and the stick."""
    T.wear(LOOK); q = T.roof(PLAIN, kind='plain', ceil=T.Ceiling(-1.42, S.HEADER[1] - .045), lamp='classic', handles='both'); [T.pillar(q, sg, PLAIN, tag=None, r=.86) for sg in (1, -1)]
    for sg in (1, -1): seat(sg * S.EYE[0], sg)
    console(); bench()
    side = T.Side(q, -1.80, DOOR_Z, tuck=(.05, -1.0, -1.25), fall=GLASS)
    zb, yb = -.640, 1.095; post = side.c.at([(zb, side.v(yb, zb))], .004)[0][0]          # where the belts come out of the pillar
    for sx in (1, -1):
        door(sx); T.sill(sx, PLAIN, kind='classic', slot=('trim', SHELL2)); T.belt(sx, PLAIN, col=0x2d2d2f, post=tuple(post), loop=False)
        T.quarter(sx, side, window=[(-.690, S.BELT + .030), (-1.125, S.BELT + .030), (-1.060, 1.285), (-.690, 1.300)], armrest=.610, belt_=(zb, yb), speaker_=(-.905, .742, .060))
    T.wear(PLAIN); c = T.floor(PLAIN, z0=E_ - .90, mats=False); [mat(c, sg) for sg in (1, -1)]; T.pedals('race', PLAIN, plate_=False); footplate(); T.loadbay(q, -1.80, REAR_Z - .20, S.FLOOR + .28, look=PLAIN, half=.52); T.backlight(q, GLASS, PLAIN, w0=.56, w1=.50, half0=.62)


# ------------------------------------------------------------------------------------------------ seats

def slashes(c, o, angle, step, shift=0.0, gap=.0044, how=(.007, .0045, .0055)):
    """Double seams that run slanting over a piece of cloth. angle: from the u axis; step: from one pair to the next; how: edge, sink, puff of the pane below."""
    o = np.asarray(o, float); lo, hi = o.min(0), o.max(0); d = np.array((math.cos(angle), math.sin(angle))); n = np.array((-d[1], d[0])); R = float(np.linalg.norm(hi - lo)); k = [float(np.dot(p, n)) for p in ((lo[0], lo[1]), (lo[0], hi[1]), (hi[0], lo[1]), (hi[0], hi[1]))]; m = (lo + hi) / 2; t = np.arange(-R, R, .005)
    for i in range(math.ceil((min(k) - shift) / step), math.floor((max(k) - shift) / step) + 1):
        for g in (-gap / 2, gap / 2) if S.LEVEL else (0,):
            q = n * (i * step + shift + g) + d * np.dot(m, d) + t[:, None] * d; ok = T.within(o, q); ok[ok] = T.away(o, q[ok]) > .005; e = np.flatnonzero(np.diff(np.r_[0, ok.astype(int), 0]))
            for a, b in zip(e[::2], e[1::2]):
                if not S.LEVEL and b - a > 8: c.pipe(q[a:b], .0013, 'soft', YELLOW, .0064, name='thread')   # the light version: one line for the pair
                elif S.LEVEL and b - a > 5: P, N = c.at(q[a:b], .0003 + T.swell(T.away(o, q[a:b]), min(hi - lo), *how)); T.stitch(P, N, YELLOW, pitch=S.pick(1, .0029, .0072), ln=S.pick(1, .0021, .0050), r=S.pick(.0005, .00056, .00054), slant=0)


def fields(c, outlines, angle, step, shift=0.0, pricks=True):
    """The middle of a seat: pieces of pricked cloth with creases between them, the slanting seams run on from one to the next."""
    for o in outlines:
        o = np.asarray(o, float); c.pane(o, 'soft', CLOTH, res=.0110, edge=.007, sink=.0045, puff=.0055, name='seat insert'); slashes(c, o, angle, step, shift)
        if best() and pricks: T.dots(c, o, .0092, .00085, 0x1a1a1b, .010, .0058)


BACK = [(.287, .000, .144, .208, .050), (.355, -.016, .144, .232, .092), (.445, -.034, .143, .247, .118), (.535, -.052, .139, .248, .106), (.625, -.070, .133, .250, .080), (.705, -.086, .125, .247, .056), (.775, -.097, .116, .226, .038),
        (.835, -.104, .109, .188, .025), (.895, -.110, .104, .164, .015), (.960, -.115, .099, .153, .010), (1.030, -.121, .094, .146, .008), (1.092, -.128, .084, .134, .004)]
CUSHION = [(.264, .004, .138, .206, .050, 1), (.241, .076, .141, .222, .070, 1), (.232, .166, .144, .232, .080, 1), (.241, .266, .149, .234, .070, 1), (.258, .356, .154, .233, .048, .95), (.270, .428, .158, .228, .029, .75), (.268, .486, .160, .220, .015, .5), (.243, .521, .160, .212, .008, .3), (.203, .533, .156, .205, .004, .2), (.168, .529, .152, .200, .003, .15)]


def seat(x, out):
    """One of the two front seats: shoulders and head in one piece round the cloth, the pads at the waist of their own, a black tray with two slots in the head."""
    look = LOOK; lift = S.EYE[1] - S.FLOOR - 1.003
    with T.gather() as g:
        b, c = T.Slab(BACK, .088, .050, .72, fat=.046), T.Slab(CUSHION, cushion=True, fat=.044); f, u, vt = b.front, b.u, b.v; a, ed, wr = u['seam'], u['edge'], u['wrap']; lap = .0006; vb, vi = b.at(.545), b.at(.722); w = lambda v: a * lerp(1.0, .93, v / vi)
        cuts = [.004, b.at(.500), b.at(.602), vi]; o = [rounded([(-w(p) + lap, p + lap), (w(p) - lap, p + lap), (w(r) - lap, r - lap), (-w(r) + lap, r - lap)], [.004, .004, *((.004,) * 2 if r < vi else (.016, .016))], 4) for p, r in zip(cuts, cuts[1:])]
        fields(f, o, math.radians(50), .042, .010)
        # -- shoulders and head: one piece of suede; the pads at the waist with their slanting upper edge
        yv = b.at(.905); hole = T.rect(.216, .050, .0245, 0, yv, n=8); q = [(-wr, vb + lap), (-a, vb + .030), (-a, vi + lap), (a, vi + lap), (a, vb + .030), (wr, vb + lap), (wr, vt - .001), (-wr, vt - .001)]; f.pane(q, 'soft', SUEDE, res=.0100, edge=.005, sink=.0024, puff=.0040, holes=[hole], name='seat shoulder')
        for sg in (1, -1):
            m = lambda p: [(sg * x_, y) for x_, y in p][::sg]; f.pane(m([(a + lap, .0), (wr - lap, .0), (wr - lap, vb - lap), (a + lap, vb + .029)]), 'soft', SUEDE, res=.0095, edge=.006, sink=.0028, puff=.0050, name='seat bolster')
            f.pipe(m([(a, .005), (a, vi)]), .0011, 'soft', look.dark, -.0012, name='seam'); f.pipe(m([(a, vb + .0295), (wr, vb)]), .0012, 'soft', look.dark, -.0012, name='seam')
            f.sew(m([(ed + .004, .02), (ed + .004, vb - .006)]), pitch=S.pick(1, .0029, .0046), ln=S.pick(1, .0021, .0034), slant=0, lift=.0052); f.sew(m([(ed + .004, vb + .012), (ed + .004, b.at(.80))]), pitch=S.pick(1, .0029, .0046), ln=S.pick(1, .0021, .0034), slant=0, lift=.0042); f.pipe(m([(wr, .004), (wr, vt * .985)]), .0022, 'soft', look.cord, .0002, name='piping')
        f.pipe([(-a, vi), (a, vi)], .0011, 'soft', look.dark, -.0012, name='seam')
        # -- the tray in the head: a frame, two slots, a plate between them
        f.pane(inset(hole, -.0004), 'trim', 0x0a0a0b, res=.02, edge=0, lift=-.0090, name='belt slot'); f.rib(hole, [(-.0050, -.010), (-.0046, .0030), (-.0020, .0050), (.0022, .0042), (.0036, .0008), (.0034, -.010)], 'trim', SHELL2, closed=True, step=.006, name='belt slot'); f.pane(T.rect(.108, .0440, .006, 0, yv, n=4), 'trim', 0x55565a, res=.02, edge=.004, sink=.003, lift=-.0010, name='belt slot')
        for sg in (1, -1): f.pipe([(sg * .054, yv - .021), (sg * .054, yv + .021)], .0022, 'trim', SHELL2, -.0010, name='belt slot')
        T.embroider(f, 'MANGO', .024, (0, b.at(1.010)), look, 0x57575a, lift=.0044, shear=0); T.lidded(b, look.but(hide=SUEDE)); T.backpanel(b, look, .33, .60, slot='soft', col=SUEDE, pocket=False); b.hind.pane(T.rect(.216, .050, .0245, 0, yv, n=6), 'trim', 0x0a0a0b, res=.02, edge=0, lift=.0014, name='belt slot'); b.hind.pipe(T.rect(.216, .050, .0245, 0, yv, n=6), .0042, 'trim', SHELL2, closed=True, step=.008, name='belt slot')
        # -- cushion: two short pieces at the back, one that runs over the front edge and spreads there to the full width
        f, u, ve = c.front, c.u, c.v; a, ed, wr = u['seam'], u['edge'], u['wrap']; cf = c.at(.392); v1, v2 = c.at(.104), c.at(.186)
        o = [rounded([(-a + lap, p + lap), (a - lap, p + lap), (a - lap, r - lap), (-a + lap, r - lap)], .004, 3) for p, r in ((.034, v1), (v1, v2))]
        o.append(rounded([(-a + lap, v2 + lap), (a - lap, v2 + lap), (a - lap, cf), (wr - lap, cf + .052), (wr - lap, ve - .001), (-wr + lap, ve - .001), (-wr + lap, cf + .052), (-a + lap, cf)], [.004, .004, .02, .004, .004, .004, .004, .02], 5)); fields(f, o, math.radians(122), .044, .008)
        for sg in (1, -1):
            m = lambda p: [(sg * x_, y) for x_, y in p][::sg]; f.pane(m([(a + lap, .034), (wr - lap, .034), (wr - lap, cf + .0505), (a + lap, cf - .001)]), 'soft', SUEDE, res=.0095, edge=.006, sink=.0028, puff=.0045, name='seat bolster'); f.pipe(m([(a, .038), (a, cf), (wr, cf + .0515)]), .0011, 'soft', look.dark, -.0012, name='seam')
            f.sew(m([(ed + .002, .05), (ed + .002, cf + .036)]), pitch=S.pick(1, .0029, .0046), ln=S.pick(1, .0021, .0034), slant=0, lift=.0047); f.pipe(m([(wr, .034), (wr, ve - .002)]), .0022, 'soft', look.cord, .0002, name='piping')
        T.rolls(look, .116, ((.243, .040, .0165), (.260, .010, .0165), (.288, .000, .0150)), slot='soft', thread=False); T.seatbase(out, look, lift, keys='manual', skirt=True, bright=0x3a3a3d); T.hinges(look, x=.214, cap=('trim', 0x2a2a2c))
    return g.move(Matrix.Translation((x, S.FLOOR + lift, S.EYE[2] - .143)))


def bench(half=.585, gap=.050, y=.31, top=.56, depth=.44, lean=.26):
    """The rear bench: two places in the cloth of the seats, a plain suede strip between and beside them."""
    look = LOOK; w = (half - gap) / 2; a = w * .60; lap = .0006
    with T.gather() as g:
        for sg in (1, -1):
            back = T.Slab([(y + top * t, -lean * top * t - .012 * math.sin(t * PI), a * (1 - .06 * t), w * (1 - .02 * t - .10 * max(0, t - .8)), .030 * (.6 + math.sin(PI * min(1, t * 1.25)) * .8) + .004) for t in wide(0, 1, 9)], .10, .042, .84, fat=.046, nv=90, nu=201)
            pad = T.Slab([(y - .012 + dy, dz * depth, a, w * wd, .030 * h, g_) for dy, dz, wd, h, g_ in ((0, .01, .97, .8, 1), (-.014, .22, 1, 1, 1), (-.012, .48, 1, 1, 1), (.004, .74, 1, .8, .9), (.012, .92, .99, .45, .6), (-.012, 1.0, .985, .2, .4), (-.07, 1.03, .98, .1, .3), (-.16, 1.02, .97, 0, .2))], cushion=True, fat=.046, nv=80, nu=161)
            with T.gather() as p:
                for sl, v0, n, ang in ((back, .004, 4, 50), (pad, .024, 3, 122)):
                    c, u, ve = sl.front, sl.u, sl.v; A, W = u['seam'], u['wrap']; e = ve * .97; cuts = wide(v0, e, n + 1); fields(c, [rounded([(-A + lap, p0 + lap), (A - lap, p0 + lap), (A - lap, p1 - lap), (-A + lap, p1 - lap)], .004, 3) for p0, p1 in zip(cuts, cuts[1:])], math.radians(ang), .046, .012)
                    for s in (1, -1): m = lambda q: [(s * x_, v) for x_, v in q][::s]; c.pane(m([(A + lap, .001), (W, .001), (W, ve - .001), (A + lap, ve - .001)]), 'soft', SUEDE, res=.012, edge=.006, sink=.0028, puff=.004, name='rear seat'); c.pipe(m([(A, .004), (A, ve - .002)]), .0011, 'soft', look.dark, -.0012, name='seam')
                    c.sew([(sg * (u['edge'] + .002), .02), (sg * (u['edge'] + .002), ve * .96)], pitch=S.pick(1, .0032, .0048), ln=S.pick(1, .0023, .0036), slant=0, lift=.0042); c.pane([(-A, e), (A, e), (A, ve - .001), (-A, ve - .001)], 'soft', SUEDE, res=.012, edge=.003, sink=.002, name='rear seat')
                T.lidded(back, look, name='rear seat'); e = back.end - back.u['wrap']; back.hind.band(-e, e, .0, back.v - .001, 7, 5, 'soft', look.carpet, name='rear seat'); T.rolls(look, w * .9, ((y + .012, .020, .015), (y + .034, -.004, .013)), slot='soft', thread=False)
            p.move(Matrix.Translation((sg * (half + gap) / 2, 0, 0)))
            box((sg * .085, y + .030, .062), (.030, .050, .018), 'trim', 0x1a1a1b, r=.004, name='buckle'); box((sg * .085, y + .0555, .062), (.024, .006, .013), 'gloss', 0xe0401c, r=.002, name='buckle')
        k = gap + .012; prof = rounded([(-k, -.030), (k, -.030), (k, .016), (-k, .016)], .012, S.pick(1, 2, 5))   # the strip in the middle, back and cushion
        sweep([(0, y + top * t, -lean * top * t - .012 * math.sin(t * PI)) for t in wide(.0, .985, S.pick(4, 7, 14))], prof, 'soft', SUEDE, up=(0, .25, .97), name='rear seat', smooth=70); sweep([(0, y - .012 + a_, b_ * depth) for a_, b_ in ((.0, .0), (-.006, .25), (-.004, .5), (.008, .76), (.012, .90), (-.004, .985), (-.050, 1.015), (-.14, 1.01))], prof, 'soft', SUEDE, up=(0, .85, .53), name='rear seat', smooth=70)
        W = half + .04; box((0, (y - .04) / 2, depth * .46), (2 * W, y - .04, depth * .92 + .02), 'soft', look.carpet, r=.012, seg=S.pick(1, 1, 3), name='rear seat'); box((0, y - .034, -.040), (2 * W, .11, .10), 'soft', look.dark, r=.006, seg=1, name='rear seat')
        sweep([(0, y - .06, -.105), (0, y + top * .985, -lean * top - .100)], [(-W, -.012), (W, -.012), (W, .012), (-W, .012)], 'soft', look.carpet, up=(0, .2, 1), name='rear seat')
    return g.move(Matrix.Translation((0, S.FLOOR, REAR_Z)))


# ------------------------------------------------------------------------------------------------ console and stick

RISE = (.232, .420, .602)                                # where the console climbs to the stack: from, to (z), and how high (y)
deck = lambda z: np.interp(z, [-.90, -.30, RISE[0], RISE[1], .95], [.505, DECK - .002, DECK, RISE[2], RISE[2]])


def console():
    """A plain plastic console: a sloping lid under the stack, the leather boot in its frame, two window switches, the handbrake."""
    T.wear(PLAIN); w = .0850; z0, z1 = -.86, .92
    with T.gather() as g:
        f, ur, ue = T.flank(deck, z0, z1, w=w, foot=.135, rail=(.0200, .0065)); n = S.pick(16, 32, 72); k = min(ue - .02, ur + .17); f.band(.0, ur, z0, z1, S.pick(4, 7, 14), n, 'soft', SHELL, name='console'); f.band(ur - .0004, k, z0, z1, 4, n, 'soft', SHELL, name='console'); f.band(k, ue, z0, z1, 4, n, 'soft', LOOK.carpet, name='tunnel carpet'); f.pipe([(k, z0), (k, z1)], .0016, 'trim', SHELL2, name='console')
    g.mirror()
    O = T.over(0, DECK, LEVER['at'][2]); L = lambda z: z - LEVER['at'][2]; gx, gy = .108, .124; hole = T.rect(gx, gy, .020, -LEVER['at'][0], 0, n=7)
    T.plate(T.rect(2 * w + .002, RISE[0] + .30, .002, 0, (L(RISE[0]) + L(-.30)) / 2), .0042, 'soft', SHELL, O @ Matrix.Translation((0, 0, -.0036)), r=.0006, holes=[np.asarray(hole)[::-1]], name='console')
    A = O @ Matrix.Translation((-LEVER['at'][0], 0, .0004)); P = np.asarray(K.rect(gx, gy, .020, S.pick(2, 4, 9))); K.ringband(A, [(K.grow(P, .0002), -.0010), (K.grow(P, .0040), .0002), (K.grow(P, .0034), .0036), (K.grow(P, .0008), .0050), (K.grow(P, -.0024), .0040), (K.grow(P, -.0036), -.0040)], 'trim', SHELL2, name='gaiter frame')
    T.gaiter(A, PLAIN.but(hide=0x343436, bright=('trim', 0x1c1c1e)), (gx - .006, gy - .006), .040, frame_=False, folds_=4)
    # -- the slope: a lid with a finger's edge at its foot
    dz, dy = RISE[1] - RISE[0], RISE[2] - DECK; tilt = math.atan2(dy, dz); ln = math.hypot(dy, dz); M = T.over(0, DECK + dy / 2, RISE[0] + dz / 2, tilt); T.plate(T.rect(2 * w + .002, ln + .010, .002), .0042, 'soft', SHELL2, M @ Matrix.Translation((0, 0, -.0036)), name='console'); T.plate(T.rect(2 * w - .012, ln - .026, .006, 0, .002, n=5), .0050, 'soft', 0x3f3d3b, M @ Matrix.Translation((0, 0, .0004)), r=.0018, seg=S.pick(1, 2, 3), name='console lid')
    T.box((0, -ln / 2 + .022, .0052), (2 * w - .040, .0050, .0022), 'trim', SHELL2, r=.0008, seg=1, M=M, name='console lid')
    # -- behind the stick
    for sg in (1, -1): T.switch(O @ Matrix.Translation((sg * .024, L(.046), .0006)), col=0x303032, bright=0x55555a)
    T.key(O @ Matrix.Translation((0, L(.046), .0004)), T.rect(.092, .044, .005, n=4), .0014, 'trim', SHELL2, name='switches')
    T.handbrake(O @ Matrix.Translation((0, L(-.205), .0006)), PLAIN.but(hide=0x343436, bright=('trim', 0x232325)), length=.215, up=.13, grip='rubber'); T.box((0, .463, -.570), (2 * w + .002, .120, .560), 'soft', SHELL, r=.006, seg=S.pick(1, 2, 3), name='console'); T.wear(LOOK)


def lever():
    """The stick alone: its pivot is the origin, y points up. A black egg on a leather neck, the pattern of the gears let into its top."""
    T.wear(PLAIN); h = LEVER['len']; M = T.over(0, 0, 0); n = S.pick(12, 26, 72); T.lathe([(.0095, -.035), (.0092, .010), (.0062, .016), (.0062, h - .030)], S.pick(6, 12, 28), 'metal', 0x6d7077, M, name='stick'); E = M @ Matrix.Translation((0, 0, h)) @ Matrix.Rotation(-.16, 4, 'X')
    T.lathe([(.0060, -.0600), (.0118, -.0590), (.0126, -.0480), (.0132, -.0465), (.0132, -.0445), (.0126, -.0430), (.0140, -.0320), (.0172, -.0180), (.0212, -.0040), (.0243, .0090), (.0250, .0170), (.0240, .0240), (.0212, .0296), (.0170, .0328), (.0110, .0342), (0, .0346)], n, 'leather', 0x3a3a3b, E, shape=lambda a: 1 - .06 * math.cos(2 * a), smooth=60, name='knob')
    F = E @ Matrix.Translation((0, .0010, .0349)); T.shiftmap(F, .0190, 0xb9babd, gears=5, reverse=None, w=.0009)
    if S.LEVEL: k = .0190 * .36; T.plate(T.rect(.0009, .0190 * .30, .0002, k, -.0190 * .15), .0003, 'soft', 0xb9babd, F, name='shift pattern'); (T.text('R', .0190 * .235, .0003, 'soft', 0xb9babd, F @ Matrix.Translation((k, -.0190 * .46, .00015)), res=2, name='shift pattern') if best() else None)


# ------------------------------------------------------------------------------------------------ doors

def door(sx):
    """A front door: padded vinyl along the top, a suede panel with a yellow double seam that climbs at the front, the armrest that runs on as a bar to the handle's
    upper end, the latch behind it, ribs and a box below."""
    B, F, look = S.BELT, S.FLOOR, LOOK; z0, z1 = DOOR_Z, min(S.SCREEN_Z + .06, S.AXF - S.WR - .06); zf = .47; e, f = z0 + .002, z1 - .002; yt = B - .084
    with T.gather() as g:
        c = T.Card(look, z0, z1, [(z0 - .02, yt), (z1 + .01, yt)], roll=.012, zf=zf, arm=.590, waist=.0, foot=.010); d = c.d
        d.pane([(e, yt + .001), (f, yt + .001), (f, B + .057), (e, B + .057)], 'soft', PAD, res=.016, edge=.005, sink=.0022, puff=.0010, name='door top'); d.pipe([(e, yt), (f, yt)], .0018, 'soft', look.dark, -.0012, name='seam')
        o = rounded([(-.580, .600), (.070, .600), (.078, .444), (.470, .444), (.488, .780), (.450, yt - .006), (-.580, yt - .006)], [.012, .012, .008, .030, .030, .030, .022], S.pick(2, 4, 7)); d.pane(o, 'soft', SUEDE, res=.017, edge=.006, sink=.0030, puff=.0022, name='door insert'); d.pipe(o, .0014, 'soft', look.dark, -.0010, closed=True, name='seam')
        d.band(z0, z1, F - .004, B + .010, S.pick(6, 10, 14), S.pick(5, 9, 12), 'soft', look.dark, lift=-.0060, name='door back'); d.pane([(e, F - .005), (f, F - .005), (f, yt - .001), (e, yt - .001)], 'trim', SHELL, res=.030, edge=.004, sink=.0014, holes=[inset(o, -.0010)], name='door card')
        s = spline([(-.578, .706), (-.30, .706), (.020, .706), (.075, .714), (.120, .748), (.215, .846)], S.pick(2, 5, 9)); [d.sew(s, k, lift=.0026, pitch=S.pick(1, .0030, .0056), ln=S.pick(1, .0022, .0040), slant=0) for k in (-.0024, .0024)]
        if not S.LEVEL: d.pipe(s, .0014, 'soft', YELLOW, .0016, name='thread')
        if best(): T.dots(d, rounded([(-.570, .716), (.030, .716), (.085, .735), (.175, yt - .014), (-.570, yt - .014)], .008, 3), .0100, .00085, 0x1a1a1b, .006, .0024)
        # -- ribs, and the box in front of them
        for i in range(S.pick(4, 10, 10)): y = .246 + i * .0168 * S.pick(2.6, 1, 1); d.rib([(-.510, y), (-.020, y)], [(-.0052, -.001), (-.0036, .0044), (.0030, .0050), (.0052, -.001)], 'trim', SHELL, step=.05, name='door ribs')
        T.pocket(c, -.004, .458, .284, .428, look, depth=.052, slot='trim', col=SHELL, sag=.0, thread=False)
        # -- armrest: a long body, its front end flows into the bar
        L = [(-.556, .584, .030, .070), (-.470, .588, .050, .086), (-.250, .590, .060, .094), (-.020, .591, .062, .090), (.060, .590, .058, .080)]; a = T.Arm(c, L, soft=.018); T.wear(PLAIN); a.dress(PLAIN, top=('soft', PAD), side=('trim', SHELL), twin=False); T.wear(LOOK)
        for v, s_ in ((.0008, -1), (a.v[-1] - .0008, 1)): P = a.c.at([(x, v) for x in wide(0, a.end, 16)])[0]; mid = P.mean(0); T.towards(T.tris(np.concatenate([P, [mid]]), [(i, i + 1, 16) for i in range(15)], 'trim', SHELL, name='door armrest'), mid + np.array((0, 0, s_)))
        X = S.XIN - .006; q = spline([(X - .036, .556, .020), (X - .044, .562, .070), (X - .052, .600, .130), (X - .054, .660, .222), (X - .052, .716, .306), (X - .040, .742, .342), (X - .012, .746, .350), (X + .012, .746, .350)], S.pick(2, 4, 9)); prof = rounded([(-.0165, -.0120), (.0165, -.0120), (.0165, .0120), (-.0165, .0120)], .0065, S.pick(1, 2, 5))
        sweep(q, prof, 'soft', PAD, up=(-.9, .30, -.35), name='door handle', smooth=60)
        M = c.board(.246, .716, .0) @ Matrix.Rotation(.56, 4, 'Z'); T.plate(T.rect(.080, .030, .006, n=5), .0240, 'trim', 0x2f2f31, M, r=.0035, seg=S.pick(1, 2, 4), name='latch'); lathe([(.0110, 0), (.0110, .0200), (.0095, .0225), (0, .0225)], S.pick(8, 16, 36), 'trim', SHELL2, M @ Matrix.Translation((-.046, 0, 0)), name='latch')
        T.plate(T.rect(.024, .052, .004), .0050, 'trim', SHELL2, c.board(-.500, B - .040, .0005), r=.0014, seg=S.pick(1, 2, 3), name='lock slide'); T.plate(T.rect(.013, .020, .003, 0, .010), .0095, 'trim', 0x434346, c.board(-.500, B - .040, .0005), r=.0016, seg=S.pick(1, 2, 3), name='lock slide')
        # -- the triangle in the window's front corner that carries the mirror, with its little lever
        x = S.XIN + .012; p = rounded([(.522, B + .010), (.812, B + .010), (.640, B + .112), (.568, B + .118)], [.006, .012, .030, .012], S.pick(2, 4, 8)); M, fl = T.frameto((x, 0, 0), (0, 0, 1), (0, 1, 0), (-1, -.10, 0)); T.plate(np.array([(q_ * fl, v) for q_, v in p])[::fl], .010, 'trim', 0x323130, M, r=.0026, seg=S.pick(1, 2, 4), name='mirror sail')
        J = M @ Matrix.Translation((.622 * fl, B + .050, .010)); lathe([(.020, -.001), (.020, .0014), (.0165, .0040), (.0070, .0052)], S.pick(10, 20, 44), 'trim', 0x232324, J, name='mirror lever'); tube([(J @ Vector(q_))[:] for q_ in ((0, 0, .003), (0, -.004, .016), (0, -.010, .026))], .0040, 'trim', 0x1c1c1d, n=S.pick(5, 8, 14), name='mirror lever'); lathe([(.0058, -.004), (.0066, .003), (.0050, .008), (0, .009)], S.pick(8, 14, 28), 'trim', 0x3a3a3c, J @ Matrix.Translation((0, -.011, .028)), name='mirror lever')
        T.glassrubber(look, z0, z1)
    if sx < 0: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


# ------------------------------------------------------------------------------------------------ the floor

def mat(c, sg):
    """A black mat with the car's name woven in, yellow over red."""
    T.mat(c, PLAIN, sg, words=''); x = sg * (S.EYE[0] + .018); z = T.pedalz() - .690
    if S.LEVEL: c.lay(T.text('MANGO', .066, .0016, 'soft', YELLOW, res=S.pick(1, 1, 4), space=1.05), (x, z + .235), flip=True, lift=.0100); c.lay(T.text('RS', .050, .0016, 'soft', RED, res=S.pick(1, 1, 4), space=1.05), (x - .052, z + .165), flip=True, lift=.0100)


def footplate():
    """The drilled aluminium plate the co-driver braces their feet on."""
    M = Matrix.Translation((-S.EYE[0] - .010, S.FLOOR + .115, T.pedalz() + .055)) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(-.55, 4, 'X'); hs = [np.array(arc(-.135 + i * .068 + (j % 2) * .034, -.075 + j * .050, .0195, n=S.pick(7, 18, 44) + 1)[:-1])[::-1] for j in range(4) for i in range(5 - j % 2)] if S.LEVEL else []
    T.plate(T.rect(.380, .230, .016, n=6), .0040, 'metal', 0x9a9da1, M, r=.0010, holes=hs, name='foot plate'); T.plate(T.rect(.372, .222, .014), .002, 'soft', 0x161617, M @ Matrix.Translation((0, 0, -.022)), name='foot plate')
