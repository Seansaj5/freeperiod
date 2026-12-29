"""The Atlas XR's cabin behind the dashboard: armchairs in saddle leather with cream piping, a wide console between two grab handles, a selector shaped like a
small grab handle, a big knurled wheel for the driving modes, a cream roof lining round a pane of glass, a bench that folds and a load bay with rails.
Pieces from art/kit/trim.py; the console is this car's own."""
from carkit import *
import carspec as S
from kit import trim as T
from kit import dash as K
from kit.trim import key, ring, rect, over, cups, armbox, tunnelsides, traywell, arc, wide, word, sign, best

NAVY, SADDLE, DEEP, WALNUT, THREAD, AMBER, SATIN, STEEL = 0x232f46, 0x8f644a, 0x4b3a30, 0x54402f, 0xe0bd8d, 0xffa21f, 0xa9aeb7, 0x767c86
LOOK = T.Look(hide=DEEP, hide2=SADDLE, insert=SADDLE, insert_slot='leather', thread=THREAD, thread2=THREAD, cord=0xd9c6a6, dark=0x1c1a1b, plastic=0x4a413b, carpet=0x4b4643, mat=0x5a524b, lining=0xb9aa92,
              accent=('soft', 0x5e4634), bright=('metal', SATIN), glow=AMBER, name='ATLAS', badge='XR', pattern=('roll', .066, .0110))
E = S.EYE[2]
DECK = .8180                                                  # height of the console at the selector
DOOR, BACK = (-.104, 1.050), (-1.040, -.140)                   # front and rear doors (z0, z1), as cut in body.py
CREASE = E - 1.02                                             # crease of the rear seats
GLASS = (1.150, -2.222)                                       # foot of the rear window (y, z)
W = .1180                                                     # half the console's width


def knurled(M, r, z0, z1, col=SATIN, cap=('metal', SATIN)):
    """A collar of knurled metal with flat ends."""
    K.ridged(M, r, z0, z1, 40, 'metal', col, h=.035, name='knurl')
    for z, s_ in ((z0, -1), (z1, 1)): lathe([(r * .98, z), (0, z)] if s_ > 0 else [(0, z), (r * .98, z)], S.pick(10, 24, 48), *cap, M, name='knurl')


def bar(P, r, col=SADDLE, ends=.030):
    """A grab bar along points P: leather with a seam along the underside, knurled collars at both ends."""
    c = spline([tuple(p) for p in P], S.pick(2, 5, 12)); tube(c, r, 'leather', col, n=S.pick(6, 14, 30), name='grab handle')
    for i, j in ((0, 1), (-1, -2)):
        a = Vector(P[i]); d = (Vector(c[j]) - Vector(c[i])).normalized(); up = Vector((0, 1, 0)) if abs(d.y) < .8 else Vector((0, 0, 1)); x = up.cross(d).normalized(); knurled(frame(a, x, d.cross(x)), r * 1.18, 0, ends)
    if S.LEVEL: T.stitch(np.array([Vector(p) + Vector((0, -r, 0)) for p in c[2:-2]]), (0, -1, 0), THREAD)


def handles():
    """Two grab handles beside the console: from its rails up into the cheeks of the tower."""
    for sg in (1, -1):
        bar([(sg * .1560, .8480, .1680), (sg * .1600, .8860, .2300), (sg * .1640, .9080, .3300), (sg * .1660, .9200, .4600), (sg * .1660, .9300, .5700), (sg * .1660, .9340, .6300)], .0125)
        box((sg * .1500, .8330, .1700), (.0280, .0380, .0420), 'metal', STEEL, r=.005 if S.LEVEL else 0, seg=S.pick(1, 2, 4), name='grab handle')


def selector(M):
    """A little grab handle lying across: two posts in a black gate, a bar with knurled ends to pull and push."""
    o = rect(.0880, .1180, .012, n=7); key(M, o, .0034, 'gloss', T.PIANO, .0010, name='shifter'); ring(M, o, .0013, *LOOK.bright, z=.0026, name='shifter')
    for x in (-.0270, .0270): key(M @ Matrix.Translation((x, 0, .0030)), rect(.0120, .0760, .0055, n=5), .0009, 'soft', 0x08090b, 0, name='shifter'); tube([(M @ Vector(p))[:] for p in ((x, -.0040, .002), (x, -.0040, .0300), (x, -.0020, .0460))], .0052, *LOOK.bright, n=S.pick(6, 12, 24), name='shifter')
    B = M @ Matrix.Translation((0, -.0020, .0500)) @ Matrix.Rotation(PI / 2, 4, 'Y'); lathe([(.0118, -.0235), (.0126, -.0120), (.0128, 0), (.0126, .0120), (.0118, .0235)], S.pick(10, 24, 52), 'leather', SADDLE, B, name='grip'); knurled(B, .0132, -.0400, -.0235); knurled(B, .0132, .0235, .0400)
    P = M @ Matrix.Translation((0, -.0440, .0032)); key(P, rect(.0200, .0110, .0030, n=4), .0022, 'gloss', 0x16181d, .0005, name='shifter'); word('P', .0070, P @ Matrix.Translation((0, 0, .0024)), 'glow', AMBER)
    for i, ch in enumerate('RND'): word(ch, .0076, M @ Matrix.Translation((0, .0370 - i * .0180, .0036)), 'glow', AMBER if i == 2 else 0xe9ecf2)


def modes(M):
    """The driving modes: a big knurled wheel, five signs round it on a black disc, a peak on its cap."""
    r = .0330; n = S.pick(18, 40, 120); lathe([(r * 1.62, -.001), (r * 1.62, .0022), (r * 1.57, .0034), (r * 1.10, .0030)], n, 'gloss', T.PIANO, M, name='mode wheel'); lathe([(r * 1.66, -.001), (r * 1.66, .0028), (r * 1.62, .0034), (r * 1.60, .0028)], n, *LOOK.bright, M, name='mode wheel'); lathe([(r * 1.12, .0028), (r * 1.12, .0036), (r * 1.05, .0036)], n, 'glow', AMBER, M, name='mode wheel')
    K.ridged(M, r, .0030, .0230, 48, 'metal', SATIN, h=.045, name='mode wheel'); lathe([(r * .99, .0230), (r * .95, .0256), (r * .86, .0266), (r * .80, .0258), (r * .78, .0244)], n, 'metal', 0xc3c8d0, M, name='mode wheel'); lathe([(r * .79, .0246), (0, .0246)], n, 'gloss', 0x101217, M, name='mode wheel')
    from cars.atlas.front import sign as peaks; peaks(M @ Matrix.Translation((0, .001, .0246)), .0300, 0xc9ced6, h=.0014)
    for i, k in enumerate(('ECO', 'ROAD', 'SPORT', 'SAND', 'ROCK')): a = math.radians(90 + 52 * (2 - i)); word(k, .0056, M @ Matrix.Translation((math.cos(a) * r * 1.36, math.sin(a) * r * 1.36, .0036)), 'glow', AMBER if i == 1 else 0xe9ecf2)


def grain(O, runs):
    """The grain of the walnut deck: fine dark and light streaks that wander along it, between its openings."""
    rnd = np.random.default_rng(7); base = lin(LOOK.accent[1]) * 1.15; m = S.pick(2, 5, 16)
    for i in range(S.pick(0, 34, 90)):
        x, w, k, ph = rnd.uniform(-W + .006, W - .006), rnd.uniform(.0004, .0015), (rnd.uniform(.62, .84) if i % 4 else rnd.uniform(1.12, 1.24)), rnd.uniform(0, 6)
        for v0, v1 in runs:
            if v1 - v0 < .01: continue
            V = np.linspace(v0, v1, m); X = np.clip(x + .0022 * np.sin(V * 17 + ph) + .0012 * np.sin(V * 41 + ph * 2), -W + .003, W - .003); T.towards(grid(np.array([[(O @ Vector((a + s_ * w, v, .0011)))[:] for a, v in zip(X, V)] for s_ in (-1, 1)]), 'soft', np.tile(np.clip(base * k, 0, 1), (2 * m, 1)), name='console grain'), (0, 5, 0))


def console():
    """The broad console: leather sides with a padded rail, a walnut deck with screwed plates of black glass, cup holders, tray and armrest."""
    z0, z1 = E - .47, .700; at = .275; slope = .06; deck = lambda z: DECK + slope * (np.maximum(z, E) - at); ang = math.atan(slope); zf = .565
    tunnelsides(deck, z0, z1, LOOK, split=at + .02, w=W, foot=.160, rail=(.0290, .0095)); O = over(0, DECK, at, ang); L = lambda z: (z - at) / math.cos(ang); a0, a1, ay = E - .32, E - .015, DECK + .078
    back, front = L(a1 - .004), L(zf + .070); w2 = 2 * W; well_ = rect(w2 - .034, .1000, .014, 0, L(a1 + .010) + .050, n=6); tr = rect(w2 - .036, .0800, .012, 0, L(.500), n=6)
    p = plate(rounded([(-W - .001, back), (W + .001, back), (W + .001, front), (-W - .001, front)], .002, 1), .0042, *LOOK.accent, O @ Matrix.Translation((0, 0, -.0035)), r=.0008, holes=[np.asarray(h)[::-1] for h in (well_, tr)], name='console panel')
    r_ = p.V @ np.array(O.to_3x3()); g = np.sin(r_[:, 0] * 130 + 2.2 * np.sin(r_[:, 1] * 9) + .6 * np.sin(r_[:, 1] * 33)); p.C = np.clip(p.C * 1.15 * (1 + .22 * g[:, None]), 0, 1)
    grain(O, ((back + .004, float(np.asarray(well_)[:, 1].min()) - .003), (float(np.asarray(well_)[:, 1].max()) + .003, float(np.asarray(tr)[:, 1].min()) - .003), (float(np.asarray(tr)[:, 1].max()) + .003, front - .004)))
    for sg in (-1, 1): tube([(O @ Vector((sg * (W - .0006), v, .0012)))[:] for v in wide(back, front, S.pick(3, 8, 20))], .0014, *LOOK.bright, n=S.pick(4, 5, 8), name='console line'); tube([(O @ Vector((sg * (W + .0320), v, -.0140)))[:] for v in wide(back, L(z1 - .02), S.pick(3, 8, 20))], .0011, 'glow', AMBER, n=S.pick(3, 4, 5), name='ambient light')
    selector(O @ Matrix.Translation((-.0560, .0100, .0006))); modes(O @ Matrix.Translation((.0560, .0160, .0006))); traywell(O, tr, LOOK, .022); ring(O, tr, .0013, *LOOK.bright, z=.0010, name='console line')
    T.keys(O @ Matrix.Translation((.0560, -.0660, .0006)), LOOK, ('hold', 'park', 'boot'), w=.0300, h=.0230, lit=(0,))
    B = O @ Matrix.Translation((-.0560, .1050, .0008)); K.startbutton(B, .0170, 0x15171c, halo=AMBER, ring_=SATIN); T.keys(O @ Matrix.Translation((.0560, .1050, .0006)), LOOK, ('lamp', 'mirror'), w=.0400, h=.0230)
    c = float(np.asarray(well_)[:, 1].mean()); M = O @ Matrix.Translation((0, 0, -.0060)); cx = (-.0500, .0500); cups(M, LOOK, ((cx[0], c), (cx[1], c)), .0385, plate_=False, depth=.054, light=True); hole = [arc(x, c, .0390, 0, TAU, S.pick(12, 24, 60) + 1)[:-1][::-1] for x in cx]
    plate(T.inset(well_, .0004), .0030, 'gloss', 0x101115, M @ Matrix.Translation((0, 0, -.0028)), r=0, holes=hole, name='cup holder'); ring(O, well_, .0013, *LOOK.bright, z=.0010, name='console line')
    armbox(a0, a1, ay, float(deck(a0)) - .02, w=W + .008, look=LOOK); box((0, float(deck(z0)) - .05, (z0 + a0) / 2), (w2, .10, a0 - z0 + .02), 'leather', LOOK.hide, r=.010, seg=2, name='tunnel end'); handles()


def cabin():
    """Everything but the dashboard and the steering wheel."""
    n = len(Part.all); T.wear(LOOK); q = T.roof(kind='glass', ceil=T.Ceiling(-1.935, S.HEADER[1] - .022), lamp='modern', handles='both'); [T.pillar(q, sg, foot=(.7680, 1.1180, 1.0350)) for sg in (1, -1)]
    T.seat('lounge', -S.EYE[0], -1, words='ATLAS'); T.seat('lounge', S.EYE[0], 1, fine=False); console()
    T.rearseats('bench', z=CREASE, y=.45, top=.62, half=.66, fold=True, fine=False)
    side = T.Side(q, GLASS[1] - .02, BACK[0] + .01, tuck=(.05, -1.2, -1.5), fall=GLASS)
    for sx in (1, -1):
        T.door(sx, 'lounge', z0=DOOR[0], z1=DOOR[1], words='ATLAS'); T.door(sx, 'lounge', z0=BACK[0], z1=BACK[1], rear=True); T.sill(sx, words='ATLAS XR'); T.belt(sx); T.bpost(sx, q, z=(DOOR[0] + BACK[1]) / 2)
        T.quarter(sx, side, window=[(-1.225, 1.160), (-1.900, 1.165), (-1.800, 1.560), (-1.225, 1.590)], belt_=(-1.170, 1.500), hook=False)
    T.floor(z0=E - 1.0); T.pedals('sport', clutch=False); T.loadbay(q, -2.190, CREASE - .20, .760, half=.62); T.backlight(q, GLASS, w0=.60, w1=.56, half0=.745)
    for p in Part.all[n:]: p.name = 'lining' if p.name in ('middle pillar', 'quarter') else p.name       # (the packer leaves a 'lining' out of the cabin seen from outside: there posts and quarters stood as sawn-off pale planks)
    for p in Part.all[n:]:                                                            # open grain on the walnut in the doors, along the car
        if p.name == 'door inlay' and S.LEVEL: u, v = p.V[:, 2], p.V[:, 1]; k = S.pick(1, .6, 1); f = np.sin(k * v * 230 + 2.6 * np.sin(u * 3.3 + v * 16) + .7 * np.sin(u * 12)) + .45 * np.sin(k * v * 610 + 3 * np.sin(u * 2.6) + u * 7); p.C = np.clip(p.C * (1 + .20 * f[:, None]), 0, 1)
    back = lambda p: float(np.mean([v[2] for v in p.V])) < E - .45
    if S.LEVEL == 1: [Part.all.remove(p) for p in Part.all[n:] if p.name in ('thread', 'speaker', 'seat pocket') and back(p)]
    if not S.LEVEL:                                                                   # the smallest version: no seams, piping behind the front seats, and no loudspeakers at all
        for p in [p for p in Part.all[n:] if p.name in ('seam', 'piping', 'speaker', 'seat pocket', 'headrest posts', 'load rails', 'lashing eyes', 'door handle', 'armrest tray') and (back(p) or p.name == 'speaker')]: Part.all.remove(p)
