"""The Cove 92's cabin behind the dashboard: one-piece high-backed seats with a slot under the head, all in brown-mauve velour; charcoal doors with a
long rounded panel of the same cloth; a black stick on a black console, the long handbrake lying along the driver's side of it; a warm grey roof with
the frame of its sunroof. What is where in the real car: car-notes/cove-real.md. Tools: art/kit/trim.py; seats, doors and console are made here.
"""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import trim as T

VINYL, DARKV, CLOTH, CLOTH2, RIB, BLACK, SATIN = 0x474544, 0x3a3938, 0x5a504e, 0x4f4644, 0x6b605e, 0x292828, 0x323130    # soft skins, the console, velour, its bolsters, its ribs, black plastic, satin black
LOOK = T.Look(hide=VINYL, hide2=VINYL, insert=CLOTH, thread=0x2c2b2b, thread2=0x857f77, cord=CLOTH2, dark=0x1b1b1a, plastic=DARKV, carpet=0x434140, mat=0x373635, lining=0x9a938b,
              accent=('trim', SATIN), bright=('trim', BLACK), glow=0x9fffc0, name='', badge='', pattern=('plain',))
SEAT = LOOK.but(hide=CLOTH2, hide2=CLOTH2, dark=0x2c2825, thread=0x48413d)
SHADE = LOOK.but(lining=0x4e4c4b)                        # pillars and quarters are charcoal, only the roof is light
DECK = .505                                              # height of the console beside the stick
LEVER = dict(at=(-.018, DECK + .042, .072), len=.128)    # pivot of lever() in the car, and from there to the middle of the knob
DOOR_Z = -.622                                           # rear edge of the doors (body.py: POST)
ROOF_Z, REAR_Z, SHELF_Y = -.56, -.90, .885               # end of the roof lining, crease of the rear seats, height of the parcel shelf
GLASS = (.930, -1.44)                                    # foot of the rear window (y, z)
q, lerp, wide = S.pick, T.lerp, T.wide


def velour(p, amount=.10, seed=7):
    """Pile that catches the light a little differently from place to place."""
    return T.pile(p, amount, seed) if p is not None and len(p.F) else p


def soften(g):
    """The seats are cloth all over, not leather."""
    for p in g:
        if p.slot == 'leather': p.slot = 'soft'
    return g


def ribs(c, o, gap, lift, axis=1, w=.0011, col=RIB):
    """The fine raised threads of the cloth, laid over a piece of it. Only close up."""
    if S.LEVEL < 2: return
    o = np.asarray(o, float); lo, hi = o.min(0), o.max(0)
    for x in np.arange(lo[axis] + gap, hi[axis] - gap * .5, gap):
        s = o[:, axis] > x; k = np.flatnonzero(s != np.roll(s, -1))
        if len(k) < 2: continue
        t = [o[i][1 - axis] + (o[(i + 1) % len(o)][1 - axis] - o[i][1 - axis]) * (x - o[i][axis]) / (o[(i + 1) % len(o)][axis] - o[i][axis]) for i in k]; a, b = min(t) + .010, max(t) - .010
        if b - a < .02: continue
        n = q(2, 7, 22); (c.band(a, b, x - w / 2, x + w / 2, n, 2, 'soft', col, lift, name='cloth rib') if axis else c.band(x - w / 2, x + w / 2, a, b, 2, n, 'soft', col, lift, name='cloth rib'))


# ------------------------------------------------------------------------------------------------ seats

# rows: y above the floor, z from the crease, half width of the flat middle, half width, how far the sides stand out
BACK = [(.287, .000, .120, .212, .040), (.355, -.016, .120, .238, .074), (.445, -.035, .121, .252, .094), (.535, -.053, .124, .254, .090), (.625, -.070, .127, .248, .068), (.705, -.085, .127, .232, .044), (.775, -.097, .122, .211, .027),
        (.835, -.106, .115, .192, .017), (.890, -.113, .108, .177, .012), (.950, -.119, .101, .165, .010), (1.005, -.125, .096, .156, .009), (1.050, -.131, .090, .146, .007)]
BASE = [(.268, .004, .126, .214, .034, 1), (.252, .076, .128, .230, .046, 1), (.247, .166, .130, .240, .052, 1), (.253, .266, .134, .244, .046, 1), (.266, .356, .140, .243, .032, .95), (.276, .428, .148, .239, .020, .75), (.272, .486, .156, .230, .011, .5), (.247, .521, .158, .221, .006, .3), (.207, .533, .156, .214, .003, .2), (.172, .529, .154, .209, .002, .15)]


def highback(x, out, fine=True):
    """A front seat in one piece: soft sides, narrowing to the head, an oval slot in a black frame right through it."""
    with gather() as g:
        b, c = T.Slab(BACK, .086, .060, .52, fat=.050), T.Slab(BASE, cushion=True, fat=.050); f, h, u, vt = b.front, b.hind, b.u, b.v; a, wr = u['seam'], u['wrap']; look = SEAT
        slot = T.rect(.142, .042, .020, 0, b.at(.892), n=9)[::1]; slot = np.array(slot); back_ = slot * [-1, 1]
        o = rounded([(-a, .0005), (a, .0005), (a, vt - .0010), (-a, vt - .0010)], [.002, .002, .004, .004], 2); velour(f.pane(o, 'soft', look.insert, res=.011, edge=.006, sink=.0030, puff=.0045, holes=[slot], name='seat insert'))
        for sg in (1, -1):
            m = lambda p: [(sg * x_, y_) for x_, y_ in p]; velour(f.pane(m([(a + .0004, .0005), (wr, .0005), (wr, vt - .001), (a + .0004, vt - .001)]), 'soft', look.hide, res=.0105, edge=.006, sink=.0028, puff=.002, name='seat bolster')); s = m([(a, .004), (a, vt - .003)]); f.pipe(s, .0012, 'soft', look.dark, -.0014, name='seam')
            if fine: f.sew(m([(a + .0046, .006), (a + .0046, vt - .006)]))
            f.pipe(m([(wr, .001), (wr, vt * .985)]), .0022, 'soft', look.cord, .0002, name='piping')
        e = b.end - wr; velour(h.pane([(-e, .0), (e, .0), (e, vt - .001), (-e, vt - .001)], 'soft', look.hide, res=.016, edge=.004, sink=.0015, holes=[back_[::-1]], name='seat back')); T.lidded(b, look)
        A, B = f.at(slot, -.0005)[0], h.at(back_, -.0005)[0]; r = lambda P: np.r_[P, P[:1]]; T.towards(grid(np.stack([r(A), r(lerp(A, B, .5)), r(B)]), 'trim', 0x1b1b1a, name='head slot', smooth=60), (A.mean(0) + B.mean(0)) / 2)
        for k, o_, n_ in ((f, slot, 1), (h, back_[::-1], 0)): k.rib(o_, [(-.0056, -.003), (-.0050, .0030), (-.0018, .0052), (.0022, .0050), (.0052, .0028), (.0056, -.003)], 'trim', BLACK, closed=True, step=.006, name='head slot')
        ribs(f, [(-a + .004, .02), (a - .004, .02), (a - .004, b.at(.84)), (-a + .004, b.at(.84))], .0085, .0049)
        # the cushion: one broad middle, soft sides, a front that rolls under
        d = c.front; v0, v1 = .035, c.v - .001; a2, w2 = c.u['seam'], c.u['wrap']; velour(d.pane(rounded([(-a2, v0), (a2, v0), (a2, v1), (-a2, v1)], .003, 2), 'soft', look.insert, res=.011, edge=.006, sink=.0030, puff=.0055, name='seat insert'))
        for sg in (1, -1):
            m = lambda p: [(sg * x_, y_) for x_, y_ in p]; velour(d.pane(m([(a2 + .0004, v0), (w2, v0), (w2, v1), (a2 + .0004, v1)]), 'soft', look.hide, res=.0105, edge=.006, sink=.0028, puff=.002, name='seat bolster')); d.pipe(m([(a2, v0 + .004), (a2, v1 - .002)]), .0012, 'soft', look.dark, -.0014, name='seam'); d.pipe(m([(w2, v0), (w2, v1)]), .0022, 'soft', look.cord, .0002, name='piping')
            if fine: d.sew(m([(a2 + .0046, v0 + .006), (a2 + .0046, v1 - .006)]))
        ribs(d, [(-a2 + .004, .06), (a2 - .004, .06), (a2 - .004, c.at(.47)), (-a2 + .004, c.at(.47))], .0085, .0059)
        T.rolls(look, .118, ((.245, .040, .0165), (.262, .010, .0165), (.290, .000, .0150)), thread=False); lift = S.EYE[1] - S.FLOOR - 1.003; T.seatbase(out, LOOK, lift, keys='manual', w=.210, bright=0x444241); T.hinges(LOOK, x=.214, col=BLACK, cap=('trim', 0x373635))
    soften(g); return g.move(Matrix.Translation((x, S.FLOOR + lift, S.EYE[2] - .143)))


def rear():
    with gather() as g: T.rearseats('buckets', SEAT, z=REAR_Z, y=.262, top=.445, half=.555, depth=.360, rest=False, gap=.050)
    soften(g)
    for p in g:
        if p.name in ('seat insert', 'seat bolster', 'seat pad'): velour(p)


# ------------------------------------------------------------------------------------------------ doors

def bowl(d, L, deep, col=0x131212, name='door handle'):
    """A hollow behind an outline on a card."""
    L = np.asarray(L, float); m = L.mean(0); R = np.array([d.at(L, .0008)[0]] + [d.at(m + (L - m) * k, -deep * f)[0] for k, f in ((.97, .35), (.92, .75), (.78, .97), (.35, 1), (.0004, 1))]); T.towards(grid(np.concatenate([R, R[:, :1]], 1), 'trim', col, name=name, smooth=70), d.at([m], .3)[0][0])


def door(sx):
    """A smooth charcoal card; in it the long panel of cloth, pointed at the rear below, with the slanting handle at its front, the latch's bowl, the strip of
    switches; low in front the oval loudspeaker, behind it the pocket."""
    look, z0, z1, flip = LOOK, DOOR_Z, min(S.SCREEN_Z + .06, S.AXF - S.WR - .06), sx < 0; B, F = S.BELT, S.FLOOR
    with gather() as g:
        c = T.Card(look, z0, z1, [(z0 - .02, B - .055), (.0, B - .060), (.36, B - .070), (z1 + .01, B - .070)], roll=.012, arm=.560, waist=.012, foot=.012); d = c.d; e, f = z0 + .002, z1 - .002
        o = np.array(spline([(x, y, 0) for x, y in [(.300, .7780), (.150, .8070), (-.100, .8250), (-.350, .8330), (-.500, .8280), (-.5640, .7750), (-.5700, .6900), (-.5450, .5950), (-.4700, .5420), (-.330, .5270), (-.150, .5400), (.060, .5820), (.220, .6250), (.325, .6720), (.3500, .7300)]], q(3, 5, 8), closed=True))[:, :2]
        sp = (.420, F + .200); L = np.asarray(T.latchline(.095, .7210, 'bezel', .130, .056)); st = rounded([(-.165, .5880), (.118, .6040), (.128, .6440), (-.155, .6240)], .012, q(1, 3, 6)); fp = rounded([(-.148, .5970), (-.045, .6025), (-.042, .6230), (-.143, .6165)], .0095, q(1, 3, 6)); oval = T.arc(0, 0, 1, n=q(12, 26, 72) + 1)[:-1]; oval = np.array([(sp[0] + x * .1060, sp[1] + y * .0790) for x, y in oval])
        d.pane([(e, F + .040), (f, F + .040), (f, B + .057), (e, B + .057)], 'soft', look.hide, res=.018, edge=.005, sink=.0024, holes=[T.inset(o, -.0010), oval] if S.LEVEL else [], name='door card'); d.pane([(e, F - .005), (f, F - .005), (f, F + .039), (e, F + .039)], 'soft', look.carpet, res=.03, edge=.003, lift=.002, name='door carpet'); d.pipe([(e, F + .0395), (f, F + .0395)], .0020, 'soft', look.dark, -.0004, name='seam')
        velour(d.pane(o, 'soft', look.insert, res=.012, edge=.009, sink=.0036, lift=q(.0060, 0, 0), puff=.0045, holes=[T.inset(L, .0015), T.inset(np.array(st), .003)], name='door insert')); d.pipe(o, .0016, 'soft', look.dark, -.0016, closed=True, name='seam'); hole = lambda P: ~(T.within(L, P) | T.within(np.array(st), P))
        if S.LEVEL == 2:  # the threads stop at the bowl and at the strip
            for y in np.arange(.545, .828, .0082):
                w = T.wide(-.57, .35, 220); P = np.stack([w, np.full(220, y)], 1); k = T.within(o, P); k[k] = T.away(o, P[k]) > .011; k &= hole(P); s = np.flatnonzero(np.diff(np.r_[0, k.astype(int), 0]))
                for i, j in zip(s[::2], s[1::2]):
                    if j - i > 6: d.band(w[i], w[j - 1], y - .0005, y + .0005, max(3, (j - i) // 8), 2, 'soft', RIB, .0044, name='cloth rib')
        T.latch(c, .095, .7210, look, 'bezel', flip, .130, .056)
        # the switches in their black strip, a hollow for the fingers behind them
        d.pane(st, 'trim', SATIN, res=q(.014, .012, .0045), edge=.003, sink=.0020, lift=.0075, wall=.0090, holes=[np.array(fp)], name='switch panel'); bowl(T.Cloth(wide(d.u0, d.u1, d.nu), wide(d.v0, d.v1, d.nv), d.P + d.N * .0066, (0, B, 0)), fp, .017, name='switch panel'); tilt = Matrix.Rotation(math.atan2(.016, .283), 4, 'Z')
        for z, y, tag in (((.020, .6170, 'window'), (.052, .6190, 'window'), (.088, .6210, 'lock')) if not flip else ((.040, .6180, 'window'),)): T.switch(c.board(z, y, .0072) @ tilt @ Matrix.Rotation(PI / 2, 4, 'Z'), flip, tag, bright=0x454342, sz=.86)
        # the handle: a padded bar that leans back
        P = [(.268, .7900, -.004), (.262, .7800, .016), (.250, .7580, .034), (.228, .7180, .038), (.206, .6780, .034), (.194, .6560, .016), (.188, .6450, -.004)]; P = np.array([c.at(z, y, h) for z, y, h in P]); P = np.array(spline([tuple(p) for p in P], q(1, 3, 7))); n = len(P); sweep(P, rounded([(-.0135, -.0085), (.0135, -.0085), (.0135, .0085), (-.0135, .0085)], .0080, q(1, 3, 6)), 'soft', DARKV, up=(-1, 0, 0), scale=lambda t: (1 + .22 * (2 * t - 1) ** 4, 1), smooth=70, name='door pull')
        # the loudspeaker: an oval cover, its little plate; the pocket
        M = c.board(*sp, .0005) @ Matrix.Diagonal((1.0, .745, 1, 1)); n = q(14, 32, 96); r = .1060; T.lathe([(r + .001, -.010), (r, .0060), (r * .965, .0100), (r * .925, .0085), (r * .905, .0062)], n, 'trim', BLACK, M, name='speaker', smooth=60); T.lathe([(r * .91, .0060), (r * .80, .0088), (r * .45, .0118), (0, .0125)], n, 'soft', 0x212120, M, name='speaker', smooth=70)
        if S.LEVEL == 2:
            R3 = np.array(M); dome = lambda Q, z: (lambda u, v, w: np.stack([u, v, w, np.ones(len(u))], 1) @ R3[:3].T)(Q[:, 0], Q[:, 1], .0132 - .0072 * (np.hypot(Q[:, 0], Q[:, 1]) / r) ** 2 + z)
            T.sieve(dome, T.arc(0, 0, r * .88, n=80)[:-1], .0050, .00165, 'trim', 0x323130, name='speaker', to=(M.to_3x3() @ Vector((0, 0, 1)))[:])
        K = c.board(sp[0] - .010, sp[1] - .018, .0130); T.key(K, T.rect(.074, .0135, .0015, n=3), .0022, 'trim', 0x353433, .0004, name='speaker')
        if S.LEVEL == 2: d.lay(text('ACTIVE SPEAKER', .0078, .0003, 'trim', 0xd4d6d9, res=2), (sp[0] - .010, sp[1] - .018), flip=flip, lift=.0153)
        T.pocket(c, z0 + .040, .260, F + .045, F + .180, look, depth=.044, slot='soft', col=look.hide, sag=.006, thread=False)
        X = c.board(.330, .8000, .0010); T.lathe([(.0115, 0), (.0105, .0030), (.0085, .0036), (.0080, .0016), (0, .0014)], q(8, 16, 36), 'trim', 0x1d1d1c, X, name='door plug'); T.lockpin(z0 + .055, slot='trim', col=BLACK); T.glassrubber(look, z0, z1)
    if sx < 0: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


# ------------------------------------------------------------------------------------------------ the console

Z0, ZP, ZT, ZB = -.780, -.0480, -.1960, -.2620           # its rear end; the end of the dashboard's black panel; of the tray's lid; where the armrest begins
XL, XR = .0500, -.0880                                   # the black part's edges; between it and the left rail lies the handbrake


def console():
    deck = lambda z: DECK + 0 * np.asarray(z, float); z1 = .345; f, ur, ue = T.flank(deck, Z0, z1, w=.0890, foot=.135, rail=(.026, .0080)); kn = ur + .175
    with gather() as g: f.band(.0, ur, Z0, z1, q(5, 9, 17), q(3, 6, 14), 'soft', VINYL, name='rail'); f.band(ur, kn, Z0, z1, q(3, 5, 9), q(3, 6, 14), 'soft', VINYL, name='console side'); f.pipe([(kn, Z0), (kn, z1)], .0018, 'soft', LOOK.dark, name='seam'); f.band(kn, ue, Z0, z1, 4, 9, 'soft', LOOK.carpet, name='tunnel carpet')
    g.mirror(); O = T.over(0, DECK, 0); P = lambda x, z, h=0.0: O @ Matrix.Translation((-x, z, h))
    # the trough the handbrake lies in, the frame behind the stick with the lid of the tray, lighter and mirror switch
    T._plate([(-.0900, ZB - .02), (.0900, ZB - .02), (.0900, .300), (-.0900, .300)], .004, 'trim', DARKV, P(0, 0, -.0055), name='console panel'); cx, w = (XL + XR) / 2, XL - XR; fr = rounded([(-w / 2, ZB - .004), (w / 2, ZB - .004), (w / 2, ZP - .0012), (-w / 2, ZP - .0012)], .003, 2); plate(fr, .0100, 'trim', SATIN, P(cx, 0, -.0032), r=.0012, seg=q(1, 1, 3), name='console panel')
    lid = rounded([(-w / 2 + .020, ZT + .006), (w / 2 - .006, ZT + .006), (w / 2 - .006, ZP - .010), (-w / 2 + .020, ZP - .010)], .010, q(1, 4, 8)); plate(T.inset(np.array(lid), -.0016), .0006, 'gloss', 0x090908, P(cx, 0, .0068), name='tray lid'); plate(lid, .0042, 'trim', 0x3e3c3c, P(cx, 0, .0068), r=.0018, seg=q(1, 2, 4), name='tray lid')
    N = P(cx + .030, ZP - .034, .0112); T.lathe([(.0165, .0002), (.0150, -.0004), (.0100, -.0026), (0, -.0036)], q(10, 20, 44), 'trim', 0x292828, N, name='tray lid', smooth=70); T.lathe([(.0170, .0000), (.0166, .0008), (.0152, .0006), (.0148, -.0002)], q(10, 20, 44), 'trim', 0x444241, N, name='tray lid'); plate(T.rect(.0060, .118, .0028, -w / 2 + .0105, (ZP + ZT) / 2 - .002, n=4), .0004, 'gloss', 0x070606, P(cx, 0, .0069), name='tray lid')
    M = P(cx + .024, (ZT + ZB) / 2 + .002, .0068); n = q(12, 24, 56); T.lathe([(.0165, 0), (.0160, .0030), (.0140, .0040), (.0130, .0010)], n, 'trim', 0x1a1a1a, M, name='lighter'); T.lathe([(.0128, .0004), (.0122, .0050), (.0100, .0062), (0, .0056)], n, 'trim', 0x333231, M, name='lighter')
    M = P(cx - .028, (ZT + ZB) / 2 + .002, .0068); T.key(M, T.rect(.044, .040, .004, n=5), .0040, 'trim', 0x20201f, .0012, name='mirror switch'); T.lathe([(.0125, .0040), (.0120, .0062), (.0100, .0070), (0, .0064)], n, 'trim', 0x373635, M @ Matrix.Translation((0, -.0045, 0)), name='mirror switch'); T.key(M @ Matrix.Translation((0, .0125, .0036)), T.rect(.026, .0070, .0020, n=4), .0030, 'trim', 0x373635, .0008, name='mirror switch')
    if S.LEVEL: [T.word(s, .0050, M @ Matrix.Translation((x, .0125, .0068)), 'glow', 0xb9bbbd) for s, x in (('L', -.0165), ('R', .0165))]
    with gather() as g: T.gaiter(P(LEVER['at'][0], LEVER['at'][2], .0072), LOOK.but(hide=0x353433), (.1020, .1240), .0520, .0200, folds_=4)
    soften(g)
    with gather() as g: T.armbox(-.560, ZB, DECK + .0920, DECK - .010, w=.100, look=LOOK.but(hide2=VINYL, thread=0x323130), latch_=True); T.box((0, DECK - .05, (Z0 - .560) / 2), (.180, .10, -.560 - Z0 + .02), 'leather', VINYL, r=.010, seg=2, name='tunnel end')
    soften(g); brake()


def brake():
    """The handbrake: a long, slim vinyl grip along the driver's side of the console, a black button in its end."""
    x, y = .0705, DECK; Q = spline([(x, y + .006, -.262), (x, y + .0165, -.200), (x, y + .0270, -.130), (x + .001, y + .0420, -.040), (x + .002, y + .0560, .036), (x + .002, y + .0610, .062)], q(2, 5, 9)); Q = np.array(Q); n = len(Q); X, Y = T.squircle(q(8, 16, 44), .78); t = np.linspace(0, 1, n); w, h = np.interp(t, [0, .3, .62, .66, .92, 1], [.0160, .0172, .0170, .0158, .0162, .0110]), np.interp(t, [0, .3, .62, .66, .92, 1], [.0135, .0180, .0186, .0172, .0176, .0118]); d = np.gradient(Q, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; up = np.cross(d, (1, 0, 0)); up *= np.sign(up[:, 1])[:, None]
    G = np.array([[Q[i] + np.array((1, 0, 0)) * a * w[i] + up[i] * b * h[i] for a, b in zip(X, Y)] for i in range(n)]); T.bodied(grid(G, 'soft', 0x3f3d3c, wrap=True, name='handbrake', smooth=70)); e = Q[-1]; M = frame(Vector(e), (1, 0, 0), Vector(up[-1])); M = M if (M.to_3x3() @ Vector((0, 0, 1))).dot(Vector(d[-1])) > 0 else M @ Matrix.Rotation(PI, 4, 'Y')
    T.lathe([(.0098, -.002), (.0092, .0020), (.0070, .0026), (.0062, .0014), (.0060, .0110), (.0048, .0130), (0, .0132)], q(8, 18, 40), 'trim', 0x1b1b1a, M, name='handbrake')
    if S.LEVEL: j = int(n * .64); tube([tuple(p) for p in G[j] * 1.0], .0010, 'soft', 0x1b1b1a, n=4, closed=True, name='seam')


def boot_and_knob():
    """The stick's own part: the boot's sleeve up to the knob, and the pear-shaped knob sewn from black leather."""
    h = LEVER['len']; n = q(12, 22, 64); hide = 0x383736; up = lambda x, y, z: (x, z, -y)
    fold = (lambda t, a: 1 + .05 * math.sin(t * 19) + .03 * math.cos(a * 3 + t * 7)) if S.LEVEL else (lambda t, a: 1); rows = []
    for t in np.linspace(0, 1, q(4, 10, 34)): r = float(np.interp(t, [0, .30, .75, 1], [.0225, .0240, .0190, .0150])); rows.append([up(r * fold(t, a) * math.cos(a), r * fold(t, a) * math.sin(a), lerp(-.006, h - .036, t)) for a in np.linspace(0, TAU, n, endpoint=False)])
    T.bodied(grid(np.array(rows), 'leather', hide, wrap=True, name='gaiter', smooth=75))
    pr = np.array(spline([(.0150, -.0430, 0), (.0160, -.0360, 0), (.0178, -.0220, 0), (.0218, -.0040, 0), (.0250, .0100, 0), (.0246, .0220, 0), (.0195, .0320, 0), (.0100, .0368, 0), (.0004, .0378, 0)], q(1, 3, 7)))[:, :2]
    T.bodied(grid(np.array([[up(r * math.cos(a), r * math.sin(a) * 1.06, h + z) for a in np.linspace(0, TAU, n, endpoint=False)] for r, z in pr]), 'leather', hide, wrap=True, name='knob', smooth=75)); T.lathe([(.0150, -.0445), (.0154, -.0425), (.0146, -.0405)], n, 'trim', 0x1b1b1a, Matrix.Translation((0, h, 0)) @ Matrix.Rotation(-PI / 2, 4, 'X'), name='knob')
    if S.LEVEL:  # one seam over the top, from front to back
        k = pr[(pr[:, 1] > -.040) & (pr[:, 0] > .003)]
        for sg in (1, -1):
            L = np.array([up(0, sg * r * 1.06, h + z) for r, z in k]); N = np.array([up(0, sg * .8, .5) for _ in k]); tube([tuple(p) for p in L], .0007, 'soft', 0x151414, n=4, name='seam')
            for e in (-1, 1): T.stitch(L + (e * .0026, 0, 0) - N * .0004, N, col=0x20201f, pitch=.0046, ln=.0034)


# ------------------------------------------------------------------------------------------------ all of it

def sunroof(r):
    """The frame of the glass panel in the roof lining, closed by its blind, and the little hollow of its catch."""
    c = r.c; o = rounded([(-.330, -.500), (.330, -.500), (.340, -.150), (-.340, -.150)], .040, q(2, 5, 9)); c.pane(o, 'soft', 0x8d867e, res=.03, edge=.006, sink=.004, lift=.0050, wall=.004, name='sunroof'); c.rib(T.inset(np.array(o), -.006), rounded([(-.0085, -.002), (.0085, -.002), (.0060, .0070), (-.0060, .0070)], .003, q(1, 2, 3)), 'soft', 0xa49d94, closed=True, step=.014, name='sunroof')
    k = T.rect(.070, .030, .012, 0, -.185, n=5); c.pane(k, 'trim', 0x302f2e, res=.03, edge=.003, lift=.0085, wall=.003, name='sunroof'); c.pane(T.rect(.030, .012, .004, 0, -.185, n=4), 'trim', 0x535250, res=.03, edge=.002, lift=.0125, wall=.004, name='sunroof')


def even():
    """The floor; its mats are of one dark tone here, with little change from place to place."""
    with gather() as g: T.floor(z0=-1.02)
    for p in g:
        if p.name == 'floor mat': m = p.C.mean(0); p.C = m + (p.C - m) * .30


def cabin():
    """Everything but the dashboard, the steering wheel and the stick."""
    T.wear(LOOK); r = T.roof(kind='plain', ceil=T.Ceiling(ROOF_Z, S.HEADER[1] - .050), lamp='nineties'); sunroof(r); [T.pillar(r, sg, SHADE, tag=None) for sg in (1, -1)]
    highback(-S.EYE[0], -1); highback(S.EYE[0], 1, fine=False); console(); rear()
    side = T.Side(r, GLASS[1] - .02, DOOR_Z, tuck=(.040, -.72, -1.10), fall=GLASS)
    for sx in (1, -1):
        door(sx); T.sill(sx, words='COVE'); T.belt(sx, col=0x555452, post=(S.XIN - .030, 1.030, -.650))
        T.quarter(sx, side, SHADE, window=[(-.735, S.BELT + .030), (-1.225, S.BELT + .040), (-.960, 1.080), (-.735, 1.150)], armrest=.580, belt_=(-.650, 1.030))
    T.backlight(r, GLASS, SHADE, w0=.56, w1=.50, half0=.640); T.shelf(GLASS[1] - .03, REAR_Z - .150, SHELF_Y, .660, half0=.640)
    even(); T.pedals('classic', plate_=False)


def lever():
    """The stick alone: its pivot is the origin, y points up."""
    T.wear(LOOK)
    with gather() as g: boot_and_knob()
    soften(g)
