"""The Zuffen GT2 RS's cabin behind the dashboard: carbon bucket seats with black heads and arched red middles, a titanium half cage where rear seats would be, black doors with a carbon band,
a loop of red webbing to open them and a red armrest that sweeps up to the front, red lining on roof and pillars, a red lid on the console. Doors, seats and cage are this car's own; the rest is art/kit/trim.py."""
from carkit import *
import carspec as S
from kit import trim as T, dash as K
from kit.trim import rect, best, wide, rounded, inset, lerp, tube, box, frameto

HIDE, BLACK, RED, THREAD, TITAN, WEAVE = 0x3b3938, 0x343231, 0x9c1c22, 0xc9222a, 0x85837f, 0xa39d95
LOOK = T.Look(hide=HIDE, hide2=RED, insert=RED, insert_slot='soft', thread=THREAD, thread2=THREAD, cord=0x2a2928, dark=0x222122, plastic=0x2f2e2d, carpet=0x2f2e2e, mat=0x363434, lining=0x861b20,
              accent=('carbon', WEAVE), bright=('metal', 0x9a9da2), glow=0xf2f4f6, name='GT2 RS', badge='RS', pattern=('plain',))
F, B, E = S.FLOOR, S.BELT, S.EYE[2]
GLASS = (.930, -1.460)                                         # foot of the rear window (y, z)


# ------------------------------------------------------------------------------------------------ doors: u is z, v the height, drawn for the left

def door(sx):
    q = S.pick; flip = sx < 0; z0, z1 = E - .270, min(S.SCREEN_Z + .06, S.AXF - S.WR - .06); e, f = z0 + .002, z1 - .002
    top, low = pchip([-.52, -.20, .10, .40, .95], [.826, .830, .836, .842, .846]), pchip([-.52, -.20, .10, .40, .95], [.792, .790, .786, .780, .776])         # the carbon band widens forward
    run = lambda a, b, n, y, dy=0.0: [(z, float(y(z)) + dy) for z in wide(a, b, q(max(3, n // 4), max(4, n // 2), n))]
    with gather() as g:
        c = T.Card(LOOK, z0, z1, [(z, float(top(z))) for z in (z0 - .02, lerp(z0, z1, .5), z1 + .01)], roll=.015, arm=.590, zf=.420, waist=.006); d = c.d; hide = dict(res=.013, edge=.005, sink=.0024)
        d.pane([(e, F - .004), (f, F - .004), (f, B - .030), (e, B - .030)], 'trim', 0x1c1b1b, res=.060, edge=0, lift=-.0050, holes=[rounded([(-.125, .6800), (.150, .6800), (.150, .7760), (-.125, .7760)], .01, 1)], name='door back')      # no light through the joints
        d.pane(run(e, f, 31, top, .0010) + [(f, B + .057), (e, B + .057)], 'leather', HIDE, name='door top', **hide); d.twin(run(e, .44, 27, top, .0110), .0030)
        d.pane(run(e, f, 31, low, .0010) + run(f, e, 31, top, -.0010), 'carbon', WEAVE, res=.016, edge=.002, sink=.0010, lift=.0030, wall=.0040, name='door band')
        # -- the oval recess and the red loop hanging in it
        o = rounded([(-.105, .7120), (.060, .6930), (.128, .7300), (.106, .7640), (-.050, .7560)], [.018, .030, .022, .016, .024], q(2, 5, 9)); m = np.array(o).mean(0); O = np.array(o)
        R = np.array([d.at(O, -.0004)[0]] + [d.at(m + (O - m) * k, -.026 * h)[0] for k, h in ((.985, .45), (.93, .85), (.80, 1), (.02, 1))]); T.towards(grid(np.concatenate([R, R[:, :1]], 1), 'trim', 0x201f1f, name='door handle', smooth=60), d.at([m], .3)[0][0]); d.rib(o, [(-.0060, -.003), (-.0050, .0022), (0, .0036), (.0046, .0016), (.0050, -.003)], 'trim', 0x3a3938, closed=True, step=.006, name='door handle')
        P = spline([d.at([p[:2]], p[2])[0][0] for p in ((.1120, .7480, -.0040), (.0900, .7290, .0090), (.0400, .7060, .0200), (-.0150, .7050, .0190), (-.0620, .7180, .0070), (-.0800, .7250, -.0050))], q(2, 4, 8)); T.ribbon(P, np.array([(-1, .25, 0)] * len(P)), .0230, 'soft', RED, name='door loop')
        # -- the middle, black suede, with a double seam running back from the recess; the switch before it
        y1 = .545; o2 = run(e, f, 31, low, -.0012)[::-1]; d.pane([(e, y1), (f, y1)] + o2, 'soft', BLACK, holes=[inset(o, -.0006)], name='door middle', **hide); d.twin([(z, .7280 + .010 * t) for t, z in zip((0, .4, 1), (-.125, -.27, z0 + .006))], .0030)
        for i in range(2 if sx > 0 else 1): T.switch(c.board(.178 + i * .040, .7060 + i * .0200, .0010) @ Matrix.Rotation(.45, 4, 'Z'), flip)
        # -- the armrest: level behind, then one sweep up and forward, standing off the door
        L = [(z0 + .010, .5880, .030, .038), (z0 + .08, .5930, .056, .044), (-.200, .5960, .064, .046), (-.060, .6000, .064, .046), (.040, .6080, .062, .044), (.130, .6400, .058, .038), (.220, .6920, .052, .034), (.300, .7440, .040, .030), (.352, .7760, .016, .020)]
        a = T.Arm(c, L); a.dress(LOOK, top=('soft', RED), side=('soft', RED))
        # -- below: hard black card, carpet, a pocket, the loudspeaker in front
        d.pane([(e, F + .057), (f, F + .057), (f, y1 - .0012), (e, y1 - .0012)], 'trim', LOOK.plastic, res=.030, edge=.003, sink=.0014, name='door card'); d.pane([(e, F - .005), (f, F - .005), (f, F + .056), (e, F + .056)], 'soft', LOOK.carpet, res=.03, edge=.003, lift=.002, name='door carpet')
        T.speaker(c.board(.350, .4300, .0010), .066, LOOK, 'mould'); T.pocket(c, z0 + .015, .230, F + .070, F + .215, LOOK, slot='trim', col=0x333130, thread=False, depth=.040); T.lockpin(z0 + .055); T.glassrubber(LOOK, z0, z1)
    if sx < 0: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


# ------------------------------------------------------------------------------------------------ seats

# y above the floor, z from the crease, half width of the flat middle, half width, how far the bolsters stand out
SHAPE = [(.287, .000, .112, .206, .060), (.355, -.016, .114, .228, .098), (.445, -.035, .118, .242, .116), (.535, -.053, .124, .247, .106), (.625, -.070, .132, .252, .084), (.700, -.084, .138, .254, .066), (.752, -.093, .138, .240, .050), (.800, -.100, .132, .206, .036), (.850, -.106, .124, .180, .026), (.905, -.108, .118, .170, .022), (.965, -.109, .112, .162, .020), (1.030, -.112, .100, .146, .016), (1.090, -.120, .082, .118, .006)]


def seat(x, out, fine=True):
    """A carbon shell in one piece to the top of the head: black leather sides and shoulders, a red middle with an arched top and two seams across it, two framed openings under a black head."""
    lift = S.EYE[1] - F - 1.003; q = S.pick; sh = ('carbon', WEAVE)
    with gather() as g:
        b, c = T.Slab(SHAPE, .060, .055, .36, fat=.034), T.Slab(T.SEATS['bucket'], cushion=True, fat=.034); f, u, vt, Y = b.front, b.u, b.v, b.at; a, ed, wr, cr, si = (u[k] for k in ('seam', 'edge', 'wrap', 'crest', 'side'))
        mir = lambda P: np.array([(x_, v) for x_, v in P] + [(-x_, v) for x_, v in P[::-1]]); one = lambda sg, P, r: rounded([(sg * x_, v) for x_, v in P][::sg], r if np.ndim(r) == 0 else r[::sg], q(1, 3, 6)); pad = dict(res=.0095, edge=.009, sink=.0080, puff=.0080)
        f.pane([(-wr - .004, .0), (wr + .004, .0), (wr + .004, vt - .0008), (-wr - .004, vt - .0008)], *sh, res=.013, edge=0, lift=-.0060, fn=lambda p: .0056 * ease((p[:, 1] - vt + .06) / .05), name='seat shell'); e = b.end - wr; b.hind.pane([(-e, .0), (e, .0), (e, vt - .001), (-e, vt - .001)], *sh, res=.015, edge=0, lift=-.004, fn=lambda p: .0038 * ease((p[:, 1] - vt + .06) / .05), name='seat shell')
        f.pipe([*[(-si, v) for v in wide(.004, vt * .94, 14)], (-si * .97, vt * .985), (-si * .86, vt - .002), (0, vt - .001), (si * .86, vt - .002), (si * .97, vt * .985), *[(si, v) for v in wide(vt * .94, .004, 14)]], .0036, 'gloss', 0x141416, -.0030, name='shell edge')
        # -- the red middle, arched at the top, with a dark cord round it; seams across
        y1, y2 = .640, .730; arch = [(a * .96, Y(.520)), (a * .90, Y(.585)), (a * .66, Y(.628)), (a * .30, Y(y1))]; o = rounded(mir([(a * .96, .012), *arch])[::-1], [.004] + [.05] * 8 + [.004], q(2, 4, 8)); T.fill(f, o, LOOK, fine=fine); f.pipe(o, .0022, 'soft', LOOK.dark, .0006, closed=True, name='seam')
        for v in (Y(.400), Y(.520)): f.pipe([(-a * .92, v), (a * .92, v)], .0016, 'soft', 0x5d1216, .0068, name='seam')
        # -- one black piece each side up over the shoulders, meeting above the arch
        yoke = [(a * .96 + .005, .006), (ed + .004, .006), (ed + .004, Y(.660)), (cr, Y(.716)), (a * .95, Y(y2)), (a * .30, Y(y2 - .024))]; ar = [(x_ + .004, v + .005) for x_, v in arch]; o = rounded(mir(yoke).tolist() + [(-x_, v) for x_, v in ar] + ar[::-1], [.004, .012, .030, .030, .020, .040] + [.040, .020, .030, .030, .012, .004] + [.05] * 8, q(1, 3, 6)); f.pane(o, 'leather', HIDE, name='seat bolster', **pad)
        for sg in (1, -1):
            f.twin([(sg * lerp(cr, ed, .55), v) for v in wide(.02, Y(.668), 13)], .0030, lift=.0078) if fine or sg == out else None
            # an opening under the head, dark, in a grey frame with a bar across it
            o = one(sg, [(a * .34, Y(.752)), (a * .98, Y(.742)), (cr * .98, Y(.775)), (a * .96, Y(.832)), (a * .42, Y(.826))], [.010, .014, .016, .016, .012]); f.pane(o, 'trim', 0x0b0b0c, res=.02, edge=0, lift=-.0040, name='belt slot'); f.pipe(o, .0058, 'trim', 0x4c4b4a, -.0020, closed=True, step=.006, name='belt slot'); f.pipe([(sg * a * .40, Y(.788)), (sg * a * 1.06, Y(.790))], .0046, 'trim', 0x4c4b4a, -.0010, name='belt slot')
        # -- the head
        o = rounded(mir([(a * .60, Y(.846)), (a * 1.06, Y(.868)), (a * 1.10, Y(.960)), (a * .98, Y(1.050)), (a * .70, vt - .012)])[::-1], [.03, .04, .05, .03, .04, .04, .03, .05, .04, .03], q(2, 4, 8)); f.pane(o, 'leather', HIDE, res=.0095, edge=.018, sink=.0120, puff=.0110, lift=.0070, wall=.010, name='headrest'); [f.twin([(sg * a * .93, v) for v in wide(Y(.880), Y(1.030), 9)], .0030, lift=.0150) for sg in (1, -1)]
        if S.LEVEL: at = (0, Y(.968)); f.lay(text('GT2 RS', .030, .0008, 'soft', 0xd8262c, shear=.18, res=S.pick(1, 1, 3), name='head script'), at, lift=.0195, flip=f.sign * np.sign(f.at([at])[1][0][2] or 1) < 0)
        T.lidded(b, LOOK)
        # -- cushion, in the lower shell
        vz, ve, uc = c.at, c.v, c.u; k = c.front; k.pane([(-uc['wrap'] - .06, .0), (uc['wrap'] + .06, .0), (uc['wrap'] + .06, ve - .001), (-uc['wrap'] - .06, ve - .001)], *sh, res=.014, edge=0, lift=-.0060, name='seat shell'); [k.pipe([(sg * uc['side'], v) for v in wide(.004, vz(.44), 14)], .0034, 'gloss', 0x141416, -.0045, name='shell edge') for sg in (1, -1)]
        a, ed, cf = uc['seam'], uc['edge'], vz(.400); o = rounded([(-a, .035), (a, .035), (a, cf), (-a, cf)], [.004, .004, .030, .030], 5); T.fill(k, o, LOOK, fine=fine); k.pipe([(-a * .95, vz(.215)), (a * .95, vz(.215))], .0016, 'soft', 0x5d1216, .0068, name='seam')
        o = rounded([(-a, cf + .008), (-.035, cf + .008), (.035, cf + .008), (a, cf + .008), (uc['ramp'] + .03, vz(.480)), (a * .9, ve - .012), (-a * .9, ve - .012), (-uc['ramp'] - .03, vz(.480))], .014, 5); k.pane(o, 'leather', HIDE, name='thigh pad', **pad)
        for sg in (1, -1): o = one(sg, [(a + .006, .010), (ed + .003, .010), (ed + .003, vz(.390)), (uc['crest'], vz(.440)), (a + .006, vz(.424))], .014); k.pane(o, 'leather', HIDE, name='seat bolster', **pad); k.twin([(sg * lerp(uc['crest'], ed, .5), v) for v in wide(.03, vz(.400), 9)], .0030, lift=.0078) if fine or sg == out else None
        T.rolls(LOOK, .108, ((.236, .040, .0165), (.254, .010, .0160), (.284, .002, .0140)), thread=False)
        for sg in (1, -1): box((sg * .226, .020 - lift, .22), (.052, .026, .50), 'trim', 0x222224, r=.003, seg=1, name='seat rail'); box((sg * .206, .085 - lift / 2, .23), (.012, .130 + lift, .40), 'trim', 0x2b2b2d, r=.004, seg=1, name='seat rail')
        box((0, .155, .25), (.40, .06, .44), 'trim', 0x222224, r=.012, seg=2, name='seat pan')
    return g.move(Matrix.Translation((x, F + lift, E - .143)))


# ------------------------------------------------------------------------------------------------ cage and the space behind the seats

def cage(q):
    """Half a cage in titanium: a hoop that follows the roof behind the seats, a cross in it with a plate where the tubes meet, two stays to the rear, feet with bolts."""
    z, r = E - .420, .0190; n, m = S.pick(6, 10, 26), S.pick(1, 3, 7); h = q.half - .046; yt = float(q.edge(z)) - .036; ym = float(q.mid(z)) - .040; x0 = S.XIN - .085; bar = lambda L, k=1.0: tube(spline(L, m) if len(L) > 2 else L, r * k, 'metal', TITAN, n=n, name='cage')
    side = [(x0, F + .02, z + .02), (x0, B - .05, z), (lerp(x0, h, .75), lerp(B, yt, .70), z), (h - .010, yt - .040, z), (h - .085, lerp(yt, ym, .5) - .004, z)]; bar(side + [(0, ym, z)] + [(-x, y, z_) for x, y, z_ in side[::-1]])
    y0, yc = B - .260, 0; T_ = [((x0 - .010, y0, z), (-(h - .070), yt - .020, z)), ((-(x0 - .010), y0, z), (h - .070, yt - .020, z))]; [bar(list(t), .92) for t in T_]; bar([(x0, y0, z), (-x0, y0, z)], .92)
    t = (x0 - .010) / (x0 - .010 + h - .070); yc = lerp(y0, yt - .020, t)
    if S.LEVEL: o = rounded([(-.075, 0), (0, -.052), (.075, 0), (0, .052)], .010, S.pick(1, 3, 6)); [T.plate(o, .003, 'metal', TITAN, frameto((0, yc, z + s * (r + .001)), (1, 0, 0), (0, 1, 0), (0, 0, s))[0], r=.0008, name='cage') for s in (1, -1)]
    for sg in (1, -1):
        foot = (sg * .520, .560, -1.300); bar([(sg * (h - .070), yt - .012, z - .005), (sg * lerp(h - .07, .52, .5), lerp(yt, .56, .45), lerp(z, -1.30, .5)), foot]); box((foot[0], foot[1] - .004, foot[2]), (.090, .008, .090), 'metal', TITAN, r=.002, name='cage'); box((sg * x0, F + .006, z + .02), (.085, .008, .085), 'metal', TITAN, r=.002, name='cage')
        if S.LEVEL: [T.bolt(Matrix.Translation((foot[0] + a * .030, foot[1], foot[2] + b_ * .030)) @ Matrix.Rotation(-PI / 2, 4, 'X'), .0055) for a in (-1, 1) for b_ in (-1, 1)]


def stowage():
    """Carpet from the floor behind the seats up over the place of the rear seats to the foot of the rear window."""
    x = S.XIN - .012; L = rounded([(-.980, F + .004), (-1.030, F + .004), (-1.070, .4300), (-1.180, .5200), (-1.330, .5560), (-1.400, .6000), (-1.452, GLASS[0] + .004)], [0, .02, .05, .06, .06, .05, 0], S.pick(1, 3, 6)); L = [p for p in L]; w = wide(-1, 1, S.pick(3, 9, 25))
    T.towards(T.pile(grid(np.array([[(x * u, y, z) for u in w] for z, y in L]), 'soft', LOOK.carpet, name='rear carpet', smooth=50), .14), (0, 1.3, -.2))
    if S.LEVEL: T.towards(plate_ := T.box((0, .5480, -1.2700), (.300, .010, .060), 'trim', LOOK.plastic, r=.004, name='rear carpet'), (0, 2, -1.2))


def lid():
    """The console runs on between the seats and ends in a box with a red suede lid."""
    box((0, (F + .5760) / 2, -.4050), (.2000, .5760 - F, .2300), 'soft', HIDE, r=.012, seg=S.pick(1, 2, 3), name='console side')
    with gather() as g: T.armbox(-.5150, -.1950, .6560, .5700, .0920, LOOK.but(hide=RED), fine=best())
    for p in g:
        if p.slot == 'leather': low = np.asarray(p.V)[:, 1].max() < .6400; p.slot, p.col = ('leather', HIDE) if low else ('soft', RED)


def cabin():
    T.wear(LOOK); q = T.roof(kind='plain', ceil=T.Ceiling(-1.18, S.HEADER[1] - .050), lamp='modern', handles=False); [T.pillar(q, sg, tag='AIRBAG') for sg in (1, -1)]
    seat(-S.EYE[0], -1); seat(S.EYE[0], 1, fine=False); sd = T.Side(q, -1.40, E - .24, fall=(GLASS[0], GLASS[1]))
    for sx in (1, -1): door(sx); T.sill(sx, words='GT2 RS'); T.belt(sx, col=0xb01a20); T.quarter(sx, sd, window=[(-.640, .960), (-1.000, .990), (-.930, 1.085), (-.660, 1.150)], hook=False)
    lid(); cage(q); stowage(); T.backlight(q, GLASS, w0=.44, w1=.48); T.floor(z0=-1.02); T.pedals('sport', clutch=False)
