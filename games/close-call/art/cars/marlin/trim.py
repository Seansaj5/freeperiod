"""The Marlin S6's cabin behind the dashboard: a nineties grand tourer for two and two halves. Seats with big sewn bolsters in graphite leather,
fluted teal suede and teal thread, a high console with a short aluminium stick, a handbrake one can grab, two shaped seats in the rear.
Everything comes from art/kit/trim.py; this file says what goes where. The dashboard begins at z = S.WHEEL[2] - .02 (see notes/trim.md, notes/dash.md).
"""
from carkit import *
import carspec as S
from kit import trim as T

LOOK = T.Look(hide=0x3a3e46, hide2=0x1a5a62, insert=0x24565e, thread=0x35dccb, thread2=0x55737a, cord=0x17191e, dark=0x15171b, plastic=0x282c33, carpet=0x23262c, mat=0x2c3138, lining=0x565b64,
              accent=('carbon', 0xffffff), bright=('metal', 0xc3c8d0), glow=0x26f9ec, name='MARLIN', badge='S6', pattern=('pleat', .036, .0070))

DECK = .533                                              # height of the console beside the stick
LEVER = dict(at=(.004, DECK + .037, .118), len=.112)     # pivot of lever() in the car, and from there to the middle of the knob
DOOR_Z = -.602                                           # rear edge of the doors, as cut in body.py
ROOF_Z, REAR_Z, SHELF_Y = -.74, -.93, .868               # end of the roof lining, crease of the rear seats, height of the parcel shelf
GLASS = (.884, -1.44)                                    # foot of the rear window (y, z)


def cabin():
    """Everything but the dashboard, the steering wheel and the stick."""
    T.wear(LOOK); q = T.roof(kind='plain', ceil=T.Ceiling(ROOF_Z, S.HEADER[1] - .050), lamp='nineties'); [T.pillar(q, sg) for sg in (1, -1)]
    T.seat('sport', -S.EYE[0], -1, words='MARLIN'); T.seat('sport', S.EYE[0], 1, words='MARLIN', fine=False)
    T.tunnel('sport', y=DECK, z0=-.80, z1=.92, at=(LEVER['at'][0], LEVER['at'][2]), signs=('lock', 'lamp', 'boot'))
    T.rearseats('buckets', z=REAR_Z, y=.262, top=.420, half=.545, depth=.380, rest=False)
    side = T.Side(q, GLASS[1] - .02, DOOR_Z, tuck=(.085, -.66, -.92), fall=GLASS)
    for sx in (1, -1):
        T.door(sx, 'nineties', z0=DOOR_Z, words='TWIN CAM 24'); T.sill(sx); T.belt(sx, post=(S.XIN - .030, 1.007, -.628))
        T.quarter(sx, side, window=[(-.655, S.BELT + .040), (-1.030, S.BELT + .045), (-.815, 1.135), (-.655, 1.195)], armrest=.560, belt_=(-.628, 1.010))
    T.backlight(q, GLASS, w0=.46, w1=.42, half0=.600); T.shelf(GLASS[1] - .03, REAR_Z - .140, SHELF_Y, .640, half0=.625)
    T.floor(z0=-1.02); T.pedals('sport')


def lever():
    """The stick alone: its pivot is the origin, y points up."""
    T.wear(LOOK); T.stick('alu', LEVER['len'])
