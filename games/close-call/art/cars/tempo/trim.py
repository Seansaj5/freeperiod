"""The Tempo 88's cabin behind the dashboard: plain grey leather seats with a sewn channel down the middle, a high broad console in one line with the centre stack,
the short lever in a leather boot, grey padded doors with a long armrest, and the narrow spine of the roof between the two gull-wing doors."""
import math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *
import carspec as S
from kit import trim as T, dash as K
from kit.dash import rect

LOOK = T.Look(hide=S.GREY, hide2=0x666869, insert=0x747678, insert_slot='leather', thread=0x9a9c9e, cord=0x5f6163, dark=0x242527, plastic=0x3a3b3d, carpet=0x4a4b4d, mat=0x434446, lining=0x7d7e80,
              accent=('trim', 0x232426), bright=('trim', 0x2c2d2f), glow=0xc9c6be, name='TEMPO', badge='T', pattern=('plain',))
DECK = S.FLOOR + (S.EYE[1] - S.FLOOR - 1.003) + .366
LEVER = dict(at=(.000, DECK + .037, S.WHEEL[2] - .170), len=T.KNOBS['golf'])


def spine(q):
    """The narrow roof between the doors: a padded beam with the lamp and two switches in it."""
    zs = np.linspace(q.z0 + .02, S.HEADER[0] - .02, S.pick(4, 10, 30)); R = []
    for z in zs: y = float(q.mid(z)); R.append([(x, v, z) for x, v in rounded([(-.105, y + .004), (-.088, y - .034), (.088, y - .034), (.105, y + .004)], .014, S.pick(1, 3, 6))])
    g = grid(np.array(R), 'leather', S.GREY, name='roof spine', smooth=50); K.towards(g, (0, .6, -.2)); z = S.HEADER[0] - .16; y = float(q.mid(z)) - .0345
    M = frame((0, y, z), (-1, 0, 0), (0, 0, -1)); M = M if M.col[2][1] < 0 else frame((0, y, z), (1, 0, 0), (0, 0, -1)); plate(rect(.110, .046, .006, n=S.pick(1, 3, 5)), .004, 'trim', 0x232426, M, r=.001, seg=1, name='roof lamp'); plate(rect(.050, .030, .004, n=S.pick(1, 3, 5)), .0010, 'gloss', 0xe9e6dc, M @ Matrix.Translation((0, 0, .004)), r=.0003, seg=1, name='roof lamp')
    if S.LEVEL: [K.toggle(M @ Matrix.Translation((x, 0, .004)), up=x > 0, size=.7, plate_=False) for x in (-.040, .040)]


def cabin():
    T.wear(LOOK); q = T.roof(kind='plain', ceil=T.Ceiling(-.72), lamp=None, handles=False); spine(q)
    for sg in (1, -1): T.pillar(q, sg, tag=None)
    T.seat('sport', -S.EYE[0], -1); T.seat('sport', S.EYE[0], 1, fine=False)
    T.tunnel('sport', stick_='gaiter', at=(LEVER['at'][0], LEVER['at'][2]), w=.112, brake=True)
    sd = T.Side(q, S.REAR, S.EYE[2] - .27)
    for sx in (1, -1): T.door(sx, 'modern', words='', sound='TELSTAR', windows=True); T.sill(sx); T.belt(sx, col=0x232426); T.quarter(sx, sd, hook=False)
    T.wall(); T.floor(); T.pedals('classic')


def lever(): T.wear(LOOK); T.stick('ball', LEVER['len'], col=0x1c1d1f)
