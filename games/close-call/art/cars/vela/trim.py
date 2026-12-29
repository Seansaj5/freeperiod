"""The Vela LM's cabin behind the dashboard: a bare carbon tub with a welded cage in it. Two fixed shells with belts in the car's green, sheets of carbon
for doors, webbing where other cars have handles, a net, an extinguisher, a start box in the middle. art/kit/trim.py makes most of it."""
from carkit import *
import carspec as S
from kit import trim as T
from kit import dash as K

GREEN, CARB, STEEL = 0x7fd02a, 0xffffff, 0x9aa1ab
LOOK = T.Look(hide=0x343b39, hide2=0x5a9c22, insert=0x46564c, thread=0xb6ff3b, cord=0x15161a, lining=0x4a514f, carpet=0x262a28, glow=0xd9ff43, accent=('carbon', CARB), name='VELA LM', badge='LM', pattern=('perf', .0062))
CAGE = 0xaab0b9


def sg_x(): return S.XIN + .066      # how far out the windscreen's pillars stand at their foot: the road must be free to 14 degrees left


def cabin():
    """Everything but the dashboard and the steering wheel."""
    T.wear(LOOK); q = T.roof(kind='bare', ceil=T.Ceiling(-.62), visors=False, lamp='race', handles=False); [T.pillar(q, sg, tag=None, r=.68, foot=(sg_x(), S.SCREEN_Y + .010, S.SCREEN_Z - .110)) for sg in (1, -1)]
    for x, o in ((-S.EYE[0], -1), (S.EYE[0], 1)): slim(x, T.seat('race', x, o, fine=o < 0)); slim(x, T.harness(x, kind='race', col=GREEN))
    T.tunnel('race', stick_='rotary', brake=False); sd = T.Side(q, S.REAR, S.EYE[2] - .27)
    for sx in (1, -1): T.door(sx, 'race', words='LM'); T.sill(sx, kind='bare'); T.quarter(sx, sd, hook=False)
    T.wall(shelf_=False); T.floor(bare=('carbon', CARB)); T.pedals('race', clutch=False); T.cage(q, col=CAGE, r=.0165, stays=None, front=False); front(q); [shoulder(sg) for sg in (1, -1)]; T.extinguisher((-S.EYE[0], S.FLOOR + .07, S.EYE[2] + .47)); T.windownet(-1)


def slim(x, g, k=.93):
    """A race driver's seat is a narrow one; the canopy leaves no more room."""
    return g.move(Matrix.Translation((x, 0, 0)) @ Matrix.Diagonal((k, 1, 1, 1)) @ Matrix.Translation((-x, 0, 0))) if g else g


def shoulder(sg):
    """The car's own shoulder as the driver sees it, outside his window: between the door's edge and the fender the real skin lies lower than he may look."""
    Z = np.linspace(-.40, 1.02, S.pick(6, 16, 60)); U = np.linspace(0, 1, S.pick(3, 5, 14)); out = pchip([-.40, .10, .62, 1.02], [.060, .046, .040, .034]); G = []
    for z in Z: w = float(out(z)); G.append([(sg * (S.XIN + .012 + w * u), S.BELT + .004 - .010 * u + .012 * math.sin(PI * min(1, u * 1.15)) - .030 * max(0, u - .8) / .2 * (z > .2), z) for u in U])
    p = grid(np.array(G), 'carbon', CARB, name='shoulder', smooth=60); n = np.cross(p.V[p.F[0][1]] - p.V[p.F[0][0]], p.V[p.F[0][2]] - p.V[p.F[0][0]])
    if n[1] < 0: p.F = [f[::-1] for f in p.F]


def front(q, r=.0165):
    """The cage's front hoop. From the driver's eye each leg lies exactly over the windscreen's pillar, so that the two take no more of the view than one."""
    zh = S.HEADER[0]; h = q.half; A = Vector((h + .004, float(q.edge(zh + .02)) - .006, zh + .044)); B = Vector((sg_x(), S.SCREEN_Y + .010, S.SCREEN_Z - .110)); d = B - A; E = Vector(S.EYE); n = S.pick(6, 10, 28); m = S.pick(1, 3, 8)
    top = [(h - .040, float(q.edge(zh + .010)) - .034, zh + .010)]   # where the kit's bars along the roof end
    for sg in (1, -1):
        lathe([(math.sin(a) * r * 1.24, math.cos(a) * r * 1.24) for a in np.linspace(PI - .001, .001, S.pick(5, 9, 20))], n, 'gloss', CAGE, place((sg * top[0][0], *top[0][1:])), name='roll cage')   # and the knot that joins three tubes
        leg = [Vector((sg * (A.x + d.x * t ** 1.25 + .004 * math.sin(t * PI)), A.y + d.y * t + .012 * math.sin(t * PI), A.z + d.z * t)) for t in (.06, .20, .42, .66, .90)]; leg = [E + (p - E) * .945 for p in leg]
        P = [(sg * x, y, z) for x, y, z in top] + [p[:] for p in leg] + [(sg * (S.XIN - .012), S.BELT - .02, S.SCREEN_Z - .11), (sg * (S.XIN - .040), S.FLOOR + .30, S.SCREEN_Z - .10)]; tube(spline(P, m), r, 'gloss', CAGE, n=n, name='roll cage')
    e = top[0]; tube(spline([(e[0], e[1], e[2]), (e[0] * .55, float(q.mid(e[2])) - .034, e[2] + .004), (0, float(q.mid(e[2])) - .028, e[2] + .005), (-e[0] * .55, float(q.mid(e[2])) - .034, e[2] + .004), (-e[0], e[1], e[2])], m), r, 'gloss', CAGE, n=n, name='roll cage')
    for sg in (1, -1):
        post = [(sg * (S.XIN - .050), S.BELT - .075, S.WHEEL[2] + .195), (sg * (S.XIN - .050), S.FLOOR + .006, S.WHEEL[2] + .262)]; tube(post, r, 'gloss', CAGE, n=n, name='roll cage')   # what the bars across the door stand on
