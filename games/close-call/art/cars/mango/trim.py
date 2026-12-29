"""The Mango RS's cabin behind the dashboard: a late-eighties hot hatch for four. Sport seats with yellow, grey and black plaid cloth in their
middles and yellow piping, the same cloth on the doors and on the split bench; window winders, bare body-coloured metal along the tops of the
doors, red belts, a golf ball on a short stick, a light grey roof, a load bay under a blind. Tools: art/kit/trim.py.
"""
import contextlib
from carkit import *
import carspec as S
from kit import trim as T
from kit.trim import best, inset, rounded, wide, lerp, arc

YELLOW, RED = 0xffc317, 0xb8161f
PLAID = [(0, .036, 0x17181c, .104), (1, .036, 0x17181c, .104), (0, .015, 0xb7b2a6, .104, .052), (1, .015, 0xb7b2a6, .104, .052), (0, .0085, YELLOW, .104), (1, .0085, YELLOW, .104)]
LOOK = T.Look(hide=0x3f4149, hide2=0x484a53, insert=0x74736d, thread=YELLOW, thread2=0x6b6d75, cord=YELLOW, dark=0x15161a, plastic=0x34363d, carpet=0x383a41, mat=0x42444c, lining=0x9a9b9c,
              accent=('trim', 0x25272d), bright=('metal', 0x8f959e), glow=0xffb347, name='MANGO', badge='RS', pattern=('tartan', PLAID))

DECK = .533                                              # height of the console beside the stick
LEVER = dict(at=(.004, DECK + .037, .150), len=.112)     # pivot of lever() in the car, and from there to the middle of the ball
DOOR_Z = -.604                                           # rear edge of the doors, as cut in body.py
E_ = S.EYE[2]
REAR_Z = E_ - .92                                        # crease of the bench
GLASS = (.945, -1.835)                                   # foot of the window in the tailgate (y, z)


@contextlib.contextmanager
def raised(up):
    """The kit lifts the cloth of the rear side panels but not the stripes of a tartan on it: lift those too, or they drown."""
    was = T.plaid; T.plaid = lambda c, o, bands, lift=.0008, ground=None: was(c, o, bands, lift + up, ground)
    try: yield
    finally: T.plaid = was


def cabin():
    """Everything but the dashboard, the steering wheel and the stick."""
    T.wear(LOOK); q = T.roof(kind='plain', ceil=T.Ceiling(-1.42, S.HEADER[1] - .045), lamp='classic', handles='both'); [T.pillar(q, sg, tag=None, r=.86) for sg in (1, -1)]
    T.seat('sport', -S.EYE[0], -1, words='MANGO'); T.seat('sport', S.EYE[0], 1, words='MANGO')
    T.tunnel('sport', y=DECK, z0=-.86, z1=.92, at=(LEVER['at'][0], LEVER['at'][2]), signs=('lock', 'lamp', 'boot'))
    T.rearseats('bench', z=REAR_Z, y=.31, top=.56, half=.585, fold=True)
    side = T.Side(q, -1.80, DOOR_Z, tuck=(.05, -1.0, -1.25), fall=GLASS)
    zb, yb = -.640, 1.095; post = side.c.at([(zb, side.v(yb, zb))], .004)[0][0]          # where the belts come out of the pillar
    for sx in (1, -1):
        door(sx); T.sill(sx); T.belt(sx, col=RED, post=tuple(post), loop=False)
        with raised(.0032): T.quarter(sx, side, window=[(-.690, S.BELT + .030), (-1.125, S.BELT + .030), (-1.060, 1.285), (-.690, 1.300)], armrest=.610, belt_=(zb, yb), speaker_=(-.905, .742, .060))
    h = q.half; T.dots(q.c, [(-h + .012, q.z0 + .02), (h - .012, q.z0 + .02), (h - .012, S.HEADER[0] + .02), (-h + .012, S.HEADER[0] + .02)], .0140, .00085, col=0x6c6d70)          # pinhole vinyl, as roofs of that time had
    T.floor(z0=E_ - .90); T.pedals('sport'); T.loadbay(q, -1.80, REAR_Z - .20, S.FLOOR + .28, half=.52); T.backlight(q, GLASS, w0=.56, w1=.50, half0=.62)


def door(sx):
    """A door with a manual winder, a chromed latch, plaid cloth between two red lines, a hard lower shell with speaker and pocket, and along the top bare
    body-coloured metal instead of padding. (Own piece: the kit's 'classic' door has pleats and a padded top.)"""
    B, F, look = S.BELT, S.FLOOR, LOOK; z0, z1 = DOOR_Z, min(S.SCREEN_Z + .06, S.AXF - S.WR - .06); zf = S.WHEEL[2] + .04; e, f = z0 + .002, z1 - .002; zz = lambda t: lerp(z0, zf, t); b = B - .070; mine = sx > 0
    with T.gather() as g:
        c = T.Card(look, z0, z1, [(z0 - .02, b), (zz(.5), b), (z1 + .01, b)], roll=.008, zf=zf, waist=.0, foot=.010); d, A = c.d, c.arm - .004
        # -- bare metal along the top, a rubber lip under it, four screws
        d.pane([(e, b + .001), (f, b + .001), (f, B + .057), (e, B + .057)], 'paint', YELLOW, res=.012, edge=.003, sink=.0010, name='door metal'); d.rib([(e, b), (f, b)], [(-.0050, -.002), (-.0046, .0026), (-.0020, .0040), (.0020, .0040), (.0046, .0026), (.0050, -.002)], 'soft', 0x15161a, step=.05, name='door line')
        for t in (.06, .36, .66, .96) if S.LEVEL else (): T.screw(c.board(zz(t), b + .020, .0006), .0036)
        # -- plaid cloth in a frame of vinyl
        y0, y1 = F + .290, b - .034; o = rounded([(zz(.045), y0), (zz(.93), y0), (zz(1.0), lerp(y0, y1, .42)), (zz(1.0), y1), (zz(.045), y1)], [.018, .04, .05, .018, .018], S.pick(2, 4, 7)); T.fill(d, o, look, name='door insert'); d.pipe(o, .0024, 'gloss', RED, .0006, closed=True, step=.010, name='door line')
        yl = F + .262; d.pane([(e, yl), (f, yl), (f, b - .006), (e, b - .006)], 'leather', look.hide, res=.018, edge=.004, sink=.0016, holes=[inset(o, -.001)], name='door band'); d.sew(inset(o, -.011), closed=True)
        # -- the hard lower shell, a kick strip of carpet
        r = .068; sp = (zf - .030, F + .170); w = arc(*sp, r + .009, n=S.pick(16, 32, 72) + 1)[:-1]; d.pane([(e, F + .062), (f, F + .062), (f, yl - .001), (e, yl - .001)], 'trim', look.plastic, res=.030, edge=.003, sink=.0014, holes=[w], name='door card'); d.pipe([(e, yl - .0004), (f, yl - .0004)], .0022, 'soft', look.dark, .0, name='seam')
        d.pane([(e, F - .005), (f, F - .005), (f, F + .061), (e, F + .061)], 'soft', look.carpet, res=.03, edge=.003, lift=.002, name='door carpet'); T.speaker(c.board(*sp, .0005), r, look, 'mould'); T.pocket(c, z0 + .030, sp[0] - r - .045, F + .078, F + .205, look, slot='trim', col=look.plastic, thread=False, depth=.042)
        d.lay(T.plate(T.rect(.046, .020, .004), .0030, 'gloss', 0xb01420, r=.0010, name='door lamp'), (z0 + .045, F + .034), lift=.0025)
        # -- armrest with a pull at its front end
        L = [(zz(.08), A - .006, .028, .026), (zz(.14), A, .058, .036), (zz(.40), A + .002, .066, .040), (zz(.58), A + .012, .060, .038), (zz(.70), A + .040, .050, .032), (zz(.78), A + .076, .024, .024)]; a = T.Arm(c, L, soft=.020); a.dress(look, twin=False)
        for v, s_ in ((.0008, -1), (a.v[-1] - .0008, 1)): P = a.c.at([(x, v) for x in wide(0, a.end, 16)])[0]; mid = P.mean(0); T.towards(T.tris(np.concatenate([P, [mid]]), [(i, i + 1, 16) for i in range(15)], 'leather', look.hide2, name='door armrest'), mid + np.array((0, 0, s_)))
        T.latch(c, zz(.60), y1 - .042, look, 'chrome', sx < 0); T.winder(c.board(zz(.885), lerp(y0, A, .45), .004), look, 2.3); T.lockpin(z0 + .06, *look.bright, tall=.016)
        # -- the triangle in the window's front corner that carries the mirror, with its little lever
        x = S.XIN + .012; p = rounded([(.522, B + .010), (.812, B + .010), (.640, B + .112), (.568, B + .118)], [.006, .012, .030, .012], S.pick(2, 4, 8)); M, fl = T.frameto((x, 0, 0), (0, 0, 1), (0, 1, 0), (-1, -.10, 0)); T.plate(np.array([(q * fl, v) for q, v in p])[::fl], .010, 'trim', 0x25272d, M, r=.0026, seg=S.pick(1, 2, 4), name='mirror sail')
        K = M @ Matrix.Translation((.622 * fl, B + .050, .010)); lathe([(.020, -.001), (.020, .0014), (.0165, .0040), (.0070, .0052)], S.pick(10, 20, 44), 'trim', 0x17181c, K, name='mirror lever'); tube([(K @ Vector(q))[:] for q in ((0, 0, .003), (0, -.004, .016), (0, -.010, .026))], .0040, 'trim', 0x101115, n=S.pick(5, 8, 14), name='mirror lever'); lathe([(.0058, -.004), (.0066, .003), (.0050, .008), (0, .009)], S.pick(8, 14, 28), 'trim', 0x3a3c44, K @ Matrix.Translation((0, -.011, .028)), name='mirror lever')
        T.glassrubber(look, z0, z1)
    if sx < 0: m = g.mirror(); [Part.all.remove(p) for p in g]; return m
    return g


def lever():
    """The stick alone: its pivot is the origin, y points up."""
    T.wear(LOOK); T.stick('golf', LEVER['len'])
