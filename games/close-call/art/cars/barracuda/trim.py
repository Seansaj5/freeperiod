"""The Barracuda 8's cabin behind the dashboard: a hot rod of the late sixties, trimmed anew. High-backed buckets with upright pleats in red
leather, piped in cream, chromed mouldings on seats and doors, a slim box on the carpeted hump, a long bent stick with a cue ball, a plain
bench in the rear. Everything comes from art/kit/trim.py; this file says what goes where.
"""
from carkit import *
import carspec as S
from kit import trim as T

LOOK = T.Look(hide=0x5e1a24, hide2=0x7e2430, insert=0x9a2836, insert_slot='leather', thread=0xf1c491, cord=0xe8dcc4, bright=('metal', 0xb4bac4), accent=('gloss', 0x8a5230), dark=0x1c1518, plastic=0x2b2225,
              carpet=0x3a1c22, mat=0x2f171c, lining=0x7e756b, name='BARRACUDA', badge='8', glow=0xffac53, pattern=('pleat', .046, .0085))

DOOR_Z = -.835                                           # rear edge of the doors, as cut in body.py
STICK = (.0, -.030)                                      # x, z of the stick's foot
DECK = .604                                              # height of the console beside it
LEVER = dict(at=(STICK[0], DECK + .012, STICK[1]), len=.185)
ROOF_Z, REAR_Z = -.98, -1.13                             # end of the roof lining, crease of the rear bench
GLASS = (.955, -1.70)                                    # foot of the rear window (y, z)


def cabin():
    """Everything but the dashboard, the steering wheel and the stick."""
    T.wear(LOOK); q = T.roof(kind='ribs', ceil=T.Ceiling(ROOF_Z, S.HEADER[1] - .050), lamp='classic', handles=False); [T.pillar(q, sg, tag=None, bright=True, foot=(S.XIN + .002, .926, .470)) for sg in (1, -1)]
    T.seat('classic', -S.EYE[0], -1, words='BARRACUDA'); T.seat('classic', S.EYE[0], 1, words='BARRACUDA', fine=S.LEVEL == 2)
    T.tunnel('classic', y=DECK, z0=-1.02, stick_='rubber', at=STICK); T.rearseats('plain', z=REAR_Z, y=.260, top=.440, half=.560, depth=.400, rest=False)
    side = T.Side(q, GLASS[1] - .02, DOOR_Z, tuck=(.085, -.88, -1.12), fall=GLASS)
    for sx in (1, -1):
        T.door(sx, 'classic', z0=DOOR_Z, words='6.4'); T.sill(sx, kind='classic', z0=DOOR_Z + .02); T.belt(sx, col=0x201c20, post=(S.XIN - .030, 1.030, -.860))
        T.quarter(sx, side, window=[(-.875, S.BELT + .040), (-1.200, S.BELT + .045), (-1.080, 1.130), (-.875, 1.215)], armrest=.560, belt_=(-.862, 1.030))
    T.backlight(q, GLASS, w0=.50, w1=.46, half0=.620); T.shelf(GLASS[1] - .03, REAR_Z - .150, .900, .640, half0=.635)
    T.floor(z0=-1.20); T.pedals('classic')


def lever():
    """The stick alone: its pivot is the origin, y points up. A chromed rod that leaves the boot forwards, bends back to the driver's hand and stands up again under a cue ball."""
    T.wear(LOOK); h = LEVER['len']; n = S.pick(8, 16, 36); k = S.pick(3, 6, 14)
    P = spline([(0, -.040, .010), (0, .004, .018), (0, .040, .031), (0, .078, .036), (0, .112, .020), (0, .140, .004), (0, h - .024, 0)], k); sweep(P, circle(1, n, (.0088, .0062)), 'metal', 0xb4bac4, up=(1, 0, 0), scale=lambda t: (1.12 - .22 * t, 1.12 - .22 * t), name='stick', smooth=60)
    with gather() as g: T.stick('cue', h)
    for p in [p for p in g if p.name == 'stick']: Part.all.remove(p)
    for y, z in ((.022, .0246), (.031, .0280)): tube([(sg * .0125, y, z) for sg in (-1, 1)], .0036, 'metal', 0x8b919b, n=S.pick(5, 6, 6), name='stick bolt')       # the two bolts that hold it to the box
